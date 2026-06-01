from datetime import datetime, timedelta

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.config import settings
from app.models import (
    Course,
    CourseGroupEnrollment,
    CourseTeacher,
    Group,
    GroupMember,
    Lecture,
    Module,
    OtpStatus,
    Status,
    TelegramOtp,
    User,
    UserRole,
)
from app.schemas import CourseDetailOut, CourseOut, EnrolledGroupOut, LectureOut, ModuleOut, TeacherCourseOut, UserOut
from app.security import create_access_token, generate_otp, hash_secret, verify_secret


def serialize_course(course: Course, progress: int = 0) -> CourseOut:
    lesson_count = sum(len(module.lectures) for module in course.modules)
    return CourseOut(
        id=course.id,
        title=course.title,
        description=course.description,
        level=course.level,
        language=course.language,
        cover_image=course.cover_image,
        duration_minutes=course.duration_minutes,
        status=course.status,
        lesson_count=lesson_count,
        teacher_names=[assignment.teacher.name for assignment in course.teachers],
        progress=progress,
    )


def serialize_course_detail(course: Course, progress: int = 0) -> CourseDetailOut:
    base = serialize_course(course, progress)
    modules = [
        ModuleOut(
            id=module.id,
            title=module.title,
            position=module.position,
            lectures=[
                LectureOut(
                    id=lecture.id,
                    title=lecture.title,
                    description=lecture.description,
                    duration_minutes=lecture.duration_minutes,
                    position=lecture.position,
                    video_url=lecture.video_url,
                )
                for lecture in module.lectures
            ],
        )
        for module in course.modules
    ]
    return CourseDetailOut(**base.model_dump(), modules=modules, instructors=[UserOut.model_validate(a.teacher) for a in course.teachers])


def issue_token(user: User):
    return {
        "access_token": create_access_token(user.id, user.role.value),
        "must_change_password": user.must_change_password,
        "user": user,
    }


def authenticate_email(db: Session, email: str, password: str) -> User:
    user = db.scalar(select(User).where(User.email == email.lower()))
    if not user or not verify_secret(password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if user.status != Status.active:
        raise HTTPException(status_code=403, detail="User is inactive")
    return user


def request_telegram_otp(db: Session, phone_number: str) -> str | None:
    user = db.scalar(select(User).where(User.phone_number == phone_number))
    if not user or user.status != Status.active:
        raise HTTPException(status_code=404, detail="No active user with this phone number")

    code = generate_otp()
    otp = TelegramOtp(
        phone_number=phone_number,
        code_hash=hash_secret(code),
        expires_at=datetime.utcnow() + timedelta(minutes=5),
    )
    db.add(otp)
    db.commit()

    # Production integration point: call Telegram Gateway sendVerificationMessage here.
    # In development we expose the code so the flow can be tested without paid gateway credentials.
    return code if settings.dev_auth_codes else None


def verify_telegram_otp(db: Session, phone_number: str, code: str) -> User:
    otp = db.scalar(
        select(TelegramOtp)
        .where(TelegramOtp.phone_number == phone_number, TelegramOtp.status == OtpStatus.pending)
        .order_by(TelegramOtp.created_at.desc())
    )
    if not otp or otp.expires_at < datetime.utcnow():
        raise HTTPException(status_code=400, detail="OTP expired or not found")
    if otp.attempts >= 5:
        raise HTTPException(status_code=429, detail="Too many attempts")
    otp.attempts += 1
    if not verify_secret(code, otp.code_hash):
        db.commit()
        raise HTTPException(status_code=400, detail="Invalid OTP")
    user = db.scalar(select(User).where(User.phone_number == phone_number, User.status == Status.active))
    if not user:
        raise HTTPException(status_code=404, detail="No active user with this phone number")
    otp.status = OtpStatus.verified
    db.commit()
    return user


def course_query():
    return select(Course).options(
        selectinload(Course.modules).selectinload(Module.lectures),
        selectinload(Course.teachers).selectinload(CourseTeacher.teacher),
    )


def student_courses(db: Session, student: User) -> list[Course]:
    return list(
        db.scalars(
            course_query()
            .join(CourseGroupEnrollment)
            .join(Group)
            .join(GroupMember)
            .where(
                GroupMember.student_id == student.id,
                GroupMember.status == Status.active,
                CourseGroupEnrollment.status == Status.active,
                Course.status == Status.active,
            )
            .distinct()
        )
    )


def ensure_student_course_access(db: Session, student: User, course_id: str) -> Course:
    course = db.scalar(course_query().where(Course.id == course_id))
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    accessible = any(existing.id == course_id for existing in student_courses(db, student))
    if not accessible:
        raise HTTPException(status_code=403, detail="Course is not assigned to your group")
    return course


def teacher_course_ids(db: Session, teacher_id: str) -> set[str]:
    return set(db.scalars(select(CourseTeacher.course_id).where(CourseTeacher.teacher_id == teacher_id)))


def ensure_teacher_course_access(db: Session, teacher: User, course_id: str) -> Course:
    course = db.scalar(course_query().where(Course.id == course_id))
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    if course_id not in teacher_course_ids(db, teacher.id):
        raise HTTPException(status_code=403, detail="Course is not assigned to this teacher")
    return course


def teacher_course_detail(db: Session, course: Course) -> TeacherCourseOut:
    detail = serialize_course_detail(course)
    groups: list[EnrolledGroupOut] = []
    students_by_id: dict[str, User] = {}
    for enrollment in course.group_enrollments:
        groups.append(
            EnrolledGroupOut(
                id=enrollment.group.id,
                name=enrollment.group.name,
                status=enrollment.status,
                enrolled_at=enrollment.enrolled_at,
            )
        )
        if enrollment.status == Status.active:
            for member in enrollment.group.members:
                if member.status == Status.active:
                    students_by_id[member.student.id] = member.student
    return TeacherCourseOut(
        **detail.model_dump(),
        groups=groups,
        students=[UserOut.model_validate(student) for student in students_by_id.values()],
    )


def add_module_with_lecture(db: Session, course: Course, title: str, lecture_title: str, position: int) -> None:
    module = Module(course=course, title=title, position=position)
    module.lectures.append(Lecture(title=lecture_title, position=1, duration_minutes=8))
    db.add(module)
