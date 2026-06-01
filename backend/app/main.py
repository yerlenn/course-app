from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.config import settings
from app.database import Base, SessionLocal, engine, get_db
from app.deps import current_user, require_role
from app.models import (
    Course,
    CourseGroupEnrollment,
    CourseTeacher,
    Group,
    GroupMember,
    GroupTeacher,
    Lecture,
    Module,
    Status,
    User,
    UserRole,
)
from app.schemas import (
    ChangePasswordIn,
    AdminCourseDetailOut,
    CourseDetailOut,
    CourseIn,
    CourseOut,
    EnrolledGroupOut,
    GroupEnrollIn,
    GroupCourseOut,
    GroupDetailOut,
    GroupTeacherIn,
    GroupIn,
    GroupMemberIn,
    GroupOut,
    LectureIn,
    LectureOut,
    LoginEmailIn,
    ModuleIn,
    TeacherAssignIn,
    TeacherCourseOut,
    TelegramRequestIn,
    TelegramRequestOut,
    TelegramVerifyIn,
    TokenOut,
    UserCreate,
    UserCreateOut,
    UserDetailOut,
    UserGroupOut,
    UserOut,
)
from app.security import generate_temp_password, hash_secret, verify_secret
from app.services import (
    add_module_with_lecture,
    authenticate_email,
    course_query,
    ensure_student_course_access,
    ensure_teacher_course_access,
    issue_token,
    request_telegram_otp,
    serialize_course,
    serialize_course_detail,
    student_courses,
    teacher_course_detail,
    verify_telegram_otp,
)


app = FastAPI(title=settings.app_name)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup() -> None:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_demo(db)


def seed_demo(db: Session) -> None:
    admin = db.scalar(select(User).where(User.email == "admin@example.com"))
    if not admin:
        admin = User(
            role=UserRole.admin,
            name="Admin",
            email="admin@example.com",
            password_hash=hash_secret("admin12345"),
            phone_number="+77000000001",
            must_change_password=False,
        )
        db.add(admin)

    teacher = db.scalar(select(User).where(User.email == "teacher@example.com"))
    if not teacher:
        teacher = User(
            role=UserRole.teacher,
            name="Andrew Teacher",
            email="teacher@example.com",
            password_hash=hash_secret("teacher12345"),
            phone_number="+77000000002",
            must_change_password=False,
        )
        db.add(teacher)

    student = db.scalar(select(User).where(User.email == "student@example.com"))
    if not student:
        student = User(
            role=UserRole.student,
            name="Student Demo",
            email="student@example.com",
            password_hash=hash_secret("student12345"),
            phone_number="+77000000003",
            must_change_password=False,
        )
        db.add(student)

    group = db.scalar(select(Group).where(Group.name == "HSK 1 - May Batch"))
    if not group:
        group = Group(name="HSK 1 - May Batch", description="Beginner student group")
        db.add(group)
        db.flush()

    db.flush()

    if not db.scalar(select(GroupMember).where(GroupMember.group_id == group.id, GroupMember.student_id == student.id)):
        group.members.append(GroupMember(student=student))

    demo_courses = [
        {
            "title": "AI Prompting for Everyone",
            "description": "A structured beginner course with short lectures, clear modules, and practical examples.",
            "level": "Beginner",
            "language": "en",
            "duration_minutes": 214,
            "cover_image": "linear-gradient(135deg, #fff1f2, #e0f2fe)",
            "modules": [
                ("Module 1: Finding Information", "The AI novice and the AI power user"),
                ("Module 2: AI as a Thought Partner", "Pretrained knowledge"),
                ("Module 3: Working with Multimedia & Code", "Web search sources"),
            ],
        },
        {
            "title": "HSK 1 Standard Course",
            "description": "Core vocabulary, simple grammar, pronunciation, and everyday Chinese foundations.",
            "level": "Beginner",
            "language": "ru",
            "duration_minutes": 450,
            "cover_image": "linear-gradient(135deg, #fff7ed, #fef3c7)",
            "modules": [
                ("Вводный модуль", "Приветствие и знакомство"),
                ("Базовая грамматика", "Порядок слов в простом предложении"),
                ("Практика речи", "Диалоги на каждый день"),
            ],
        },
        {
            "title": "HSK 2 Grammar Lab",
            "description": "Sentence patterns, travel topics, and practical exercises for confident daily speech.",
            "level": "Elementary",
            "language": "ru",
            "duration_minutes": 500,
            "cover_image": "linear-gradient(135deg, #ecfeff, #dbeafe)",
            "modules": [
                ("Повторение HSK 1", "Ключевые конструкции"),
                ("Грамматика HSK 2", "Модальные глаголы"),
                ("Разговорная практика", "Путешествия и планы"),
            ],
        },
        {
            "title": "Chinese Pronunciation Essentials",
            "description": "A focused pronunciation course for tones, initials, finals, and natural rhythm.",
            "level": "Beginner",
            "language": "en",
            "duration_minutes": 157,
            "cover_image": "linear-gradient(135deg, #eef2ff, #f5f3ff)",
            "modules": [
                ("Phonetics 1.0", "Initials and finals"),
                ("Tones", "Tone pairs and tone changes"),
                ("Speaking drills", "Clear sentence rhythm"),
            ],
        },
        {
            "title": "HSK 3 Reading Sprint",
            "description": "Short texts, 600-word vocabulary practice, and guided reading strategies.",
            "level": "Intermediate",
            "language": "ru",
            "duration_minutes": 700,
            "cover_image": "linear-gradient(135deg, #f0fdf4, #dcfce7)",
            "modules": [
                ("Словарь HSK 3", "Темы и частотные слова"),
                ("Чтение", "Как читать короткие тексты"),
                ("Практика", "Разбор заданий"),
            ],
        },
        {
            "title": "Business Chinese Basics",
            "description": "Meetings, polite messages, introductions, and practical phrases for work.",
            "level": "Elementary",
            "language": "en",
            "duration_minutes": 320,
            "cover_image": "linear-gradient(135deg, #fdf2f8, #fae8ff)",
            "modules": [
                ("Introductions", "Professional self-introduction"),
                ("Messages", "Simple work chats and emails"),
                ("Meetings", "Polite questions and follow-ups"),
            ],
        },
    ]

    for course_data in demo_courses:
        course = db.scalar(select(Course).where(Course.title == course_data["title"]))
        if not course:
            course = Course(
                title=course_data["title"],
                description=course_data["description"],
                level=course_data["level"],
                language=course_data["language"],
                duration_minutes=course_data["duration_minutes"],
                cover_image=course_data["cover_image"],
            )
            db.add(course)
            db.flush()
            for index, (module_title, lecture_title) in enumerate(course_data["modules"], start=1):
                add_module_with_lecture(db, course, module_title, lecture_title, index)
        if not db.scalar(select(CourseTeacher).where(CourseTeacher.course_id == course.id, CourseTeacher.teacher_id == teacher.id)):
            course.teachers.append(CourseTeacher(teacher=teacher))
        if not db.scalar(select(CourseGroupEnrollment).where(CourseGroupEnrollment.course_id == course.id, CourseGroupEnrollment.group_id == group.id)):
            course.group_enrollments.append(CourseGroupEnrollment(group=group))

    group_teacher = db.scalar(select(GroupTeacher).where(GroupTeacher.group_id == group.id, GroupTeacher.teacher_id == teacher.id))
    if not group_teacher:
        group.teachers.append(GroupTeacher(teacher=teacher))
    elif group_teacher.status == Status.inactive:
        group_teacher.status = Status.active

    db.commit()


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/auth/login/email", response_model=TokenOut)
def login_email(payload: LoginEmailIn, db: Session = Depends(get_db)):
    user = authenticate_email(db, payload.email, payload.password)
    return issue_token(user)


@app.post("/auth/login/telegram/request-otp", response_model=TelegramRequestOut)
def login_telegram_request(payload: TelegramRequestIn, db: Session = Depends(get_db)):
    debug_code = request_telegram_otp(db, payload.phone_number)
    return TelegramRequestOut(message="OTP sent through Telegram", debug_code=debug_code)


@app.post("/auth/login/telegram/verify-otp", response_model=TokenOut)
def login_telegram_verify(payload: TelegramVerifyIn, db: Session = Depends(get_db)):
    user = verify_telegram_otp(db, payload.phone_number, payload.code)
    return issue_token(user)


@app.get("/auth/me", response_model=UserOut)
def me(user: User = Depends(current_user)):
    return user


@app.post("/auth/change-password", response_model=UserOut)
def change_password(payload: ChangePasswordIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    if not verify_secret(payload.current_password, user.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    if len(payload.new_password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters")
    user.password_hash = hash_secret(payload.new_password)
    user.must_change_password = False
    db.commit()
    db.refresh(user)
    return user


@app.get("/admin/users", response_model=list[UserOut])
def admin_users(_: User = Depends(require_role(UserRole.admin)), db: Session = Depends(get_db)):
    return list(db.scalars(select(User).order_by(User.id)))


@app.get("/admin/users/{user_id}", response_model=UserDetailOut)
def admin_user_detail(user_id: str, _: User = Depends(require_role(UserRole.admin)), db: Session = Depends(get_db)):
    user = db.scalar(
        select(User)
        .options(
            selectinload(User.group_memberships).selectinload(GroupMember.group),
            selectinload(User.group_teacher_assignments).selectinload(GroupTeacher.group),
        )
        .where(User.id == user_id)
    )
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.role == UserRole.teacher:
        groups = [
            UserGroupOut(id=assignment.group.id, name=assignment.group.name, status=assignment.status)
            for assignment in user.group_teacher_assignments
            if assignment.status == Status.active
        ]
    else:
        groups = [
            UserGroupOut(id=membership.group.id, name=membership.group.name, status=membership.status)
            for membership in user.group_memberships
            if membership.status == Status.active
        ]
    return UserDetailOut(**UserOut.model_validate(user).model_dump(), groups=groups)


@app.post("/admin/users", response_model=UserCreateOut)
def admin_create_user(payload: UserCreate, _: User = Depends(require_role(UserRole.admin)), db: Session = Depends(get_db)):
    if not payload.email and not payload.phone_number:
        raise HTTPException(status_code=400, detail="Email or phone number is required")
    temporary_password = generate_temp_password() if payload.email else None
    user = User(
        role=payload.role,
        name=payload.name,
        email=payload.email.lower() if payload.email else None,
        phone_number=payload.phone_number,
        locale=payload.locale,
        password_hash=hash_secret(temporary_password) if temporary_password else None,
        must_change_password=bool(temporary_password),
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="User email or phone already exists") from exc
    db.refresh(user)
    # Production integration point: email temporary_password to the user.
    return UserCreateOut(user=user, temporary_password=temporary_password)


@app.get("/admin/groups", response_model=list[GroupOut])
def admin_groups(_: User = Depends(require_role(UserRole.admin)), db: Session = Depends(get_db)):
    groups = db.scalars(select(Group).options(selectinload(Group.members)).order_by(Group.id))
    return [
        GroupOut(
            id=g.id,
            name=g.name,
            description=g.description,
            status=g.status,
            student_count=len([member for member in g.members if member.status == Status.active]),
        )
        for g in groups
    ]


@app.get("/admin/groups/{group_id}", response_model=GroupDetailOut)
def admin_group_detail(group_id: str, _: User = Depends(require_role(UserRole.admin)), db: Session = Depends(get_db)):
    group = db.scalar(
        select(Group)
        .options(
            selectinload(Group.members).selectinload(GroupMember.student),
            selectinload(Group.teachers).selectinload(GroupTeacher.teacher),
            selectinload(Group.enrollments).selectinload(CourseGroupEnrollment.course),
        )
        .where(Group.id == group_id)
    )
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    members = [UserOut.model_validate(member.student) for member in group.members if member.status == Status.active]
    teachers = [UserOut.model_validate(assignment.teacher) for assignment in group.teachers if assignment.status == Status.active]
    courses = [
        GroupCourseOut(id=enrollment.course.id, title=enrollment.course.title, status=enrollment.status)
        for enrollment in group.enrollments
        if enrollment.status == Status.active
    ]
    return GroupDetailOut(
        id=group.id,
        name=group.name,
        description=group.description,
        status=group.status,
        student_count=len(members),
        members=members,
        teachers=teachers,
        courses=courses,
    )


@app.post("/admin/groups", response_model=GroupOut)
def admin_create_group(payload: GroupIn, _: User = Depends(require_role(UserRole.admin)), db: Session = Depends(get_db)):
    group = Group(**payload.model_dump())
    db.add(group)
    db.commit()
    db.refresh(group)
    return GroupOut(id=group.id, name=group.name, description=group.description, status=group.status, student_count=0)


@app.post("/admin/groups/{group_id}/members")
def admin_add_group_member(group_id: str, payload: GroupMemberIn, _: User = Depends(require_role(UserRole.admin)), db: Session = Depends(get_db)):
    student = db.get(User, payload.student_id)
    group = db.get(Group, group_id)
    if not group or not student or student.role != UserRole.student:
        raise HTTPException(status_code=404, detail="Group or student not found")
    membership = db.scalar(select(GroupMember).where(GroupMember.group_id == group_id, GroupMember.student_id == payload.student_id))
    if membership:
        if membership.status == Status.active:
            raise HTTPException(status_code=409, detail="Student is already in this group")
        membership.status = Status.active
    else:
        db.add(GroupMember(group_id=group_id, student_id=payload.student_id))
    db.commit()
    return {"status": "added"}


@app.delete("/admin/groups/{group_id}/members/{student_id}")
def admin_remove_group_member(group_id: str, student_id: str, _: User = Depends(require_role(UserRole.admin)), db: Session = Depends(get_db)):
    membership = db.scalar(select(GroupMember).where(GroupMember.group_id == group_id, GroupMember.student_id == student_id))
    if not membership:
        raise HTTPException(status_code=404, detail="Membership not found")
    if membership.status == Status.inactive:
        raise HTTPException(status_code=409, detail="Student is not active in this group")
    membership.status = Status.inactive
    db.commit()
    return {"status": "removed"}


@app.post("/admin/groups/{group_id}/teachers")
def admin_add_group_teacher(group_id: str, payload: GroupTeacherIn, _: User = Depends(require_role(UserRole.admin)), db: Session = Depends(get_db)):
    teacher = db.get(User, payload.teacher_id)
    group = db.get(Group, group_id)
    if not group or not teacher or teacher.role != UserRole.teacher:
        raise HTTPException(status_code=404, detail="Group or teacher not found")
    assignment = db.scalar(select(GroupTeacher).where(GroupTeacher.group_id == group_id, GroupTeacher.teacher_id == payload.teacher_id))
    if assignment:
        if assignment.status == Status.active:
            raise HTTPException(status_code=409, detail="Teacher is already assigned to this group")
        assignment.status = Status.active
    else:
        db.add(GroupTeacher(group_id=group_id, teacher_id=payload.teacher_id))
    db.commit()
    return {"status": "assigned"}


@app.delete("/admin/groups/{group_id}/teachers/{teacher_id}")
def admin_remove_group_teacher(group_id: str, teacher_id: str, _: User = Depends(require_role(UserRole.admin)), db: Session = Depends(get_db)):
    assignment = db.scalar(select(GroupTeacher).where(GroupTeacher.group_id == group_id, GroupTeacher.teacher_id == teacher_id))
    if not assignment:
        raise HTTPException(status_code=404, detail="Teacher group assignment not found")
    if assignment.status == Status.inactive:
        raise HTTPException(status_code=409, detail="Teacher is not active in this group")
    assignment.status = Status.inactive
    db.commit()
    return {"status": "removed"}


@app.get("/admin/courses", response_model=list[CourseOut])
def admin_courses(_: User = Depends(require_role(UserRole.admin)), db: Session = Depends(get_db)):
    return [serialize_course(course) for course in db.scalars(course_query().order_by(Course.id))]


@app.post("/admin/courses", response_model=CourseOut)
def admin_create_course(payload: CourseIn, _: User = Depends(require_role(UserRole.admin)), db: Session = Depends(get_db)):
    course = Course(**payload.model_dump())
    db.add(course)
    db.commit()
    db.refresh(course)
    return serialize_course(course)


@app.get("/admin/courses/{course_id}", response_model=AdminCourseDetailOut)
def admin_course_detail(course_id: str, _: User = Depends(require_role(UserRole.admin)), db: Session = Depends(get_db)):
    course = db.scalar(
        course_query()
        .options(selectinload(Course.group_enrollments).selectinload(CourseGroupEnrollment.group))
        .where(Course.id == course_id)
    )
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    detail = serialize_course_detail(course)
    groups = [
        EnrolledGroupOut(id=enrollment.group.id, name=enrollment.group.name, status=enrollment.status, enrolled_at=enrollment.enrolled_at)
        for enrollment in course.group_enrollments
        if enrollment.status == Status.active
    ]
    return AdminCourseDetailOut(**detail.model_dump(), groups=groups)


@app.post("/admin/courses/{course_id}/teachers")
def admin_assign_teacher(course_id: str, payload: TeacherAssignIn, _: User = Depends(require_role(UserRole.admin)), db: Session = Depends(get_db)):
    teacher = db.get(User, payload.teacher_id)
    course = db.get(Course, course_id)
    if not course or not teacher or teacher.role != UserRole.teacher:
        raise HTTPException(status_code=404, detail="Course or teacher not found")
    if db.scalar(select(CourseTeacher).where(CourseTeacher.course_id == course_id, CourseTeacher.teacher_id == payload.teacher_id)):
        raise HTTPException(status_code=409, detail="Teacher is already assigned to this course")
    db.add(CourseTeacher(course_id=course_id, teacher_id=payload.teacher_id))
    db.commit()
    return {"status": "assigned"}


@app.delete("/admin/courses/{course_id}/teachers/{teacher_id}")
def admin_remove_teacher(course_id: str, teacher_id: str, _: User = Depends(require_role(UserRole.admin)), db: Session = Depends(get_db)):
    assignment = db.scalar(select(CourseTeacher).where(CourseTeacher.course_id == course_id, CourseTeacher.teacher_id == teacher_id))
    if not assignment:
        raise HTTPException(status_code=404, detail="Teacher assignment not found")
    db.delete(assignment)
    db.commit()
    return {"status": "removed"}


@app.post("/admin/courses/{course_id}/groups")
def admin_assign_group(course_id: str, payload: GroupEnrollIn, _: User = Depends(require_role(UserRole.admin)), db: Session = Depends(get_db)):
    if not db.get(Course, course_id) or not db.get(Group, payload.group_id):
        raise HTTPException(status_code=404, detail="Course or group not found")
    enrollment = db.scalar(select(CourseGroupEnrollment).where(CourseGroupEnrollment.course_id == course_id, CourseGroupEnrollment.group_id == payload.group_id))
    if enrollment:
        if enrollment.status == Status.active:
            raise HTTPException(status_code=409, detail="Group is already assigned to this course")
        enrollment.status = Status.active
    else:
        enrollment = CourseGroupEnrollment(course_id=course_id, group_id=payload.group_id, status=payload.status)
        db.add(enrollment)
    db.commit()
    return {"status": "assigned"}


@app.delete("/admin/courses/{course_id}/groups/{group_id}")
def admin_remove_group_from_course(course_id: str, group_id: str, _: User = Depends(require_role(UserRole.admin)), db: Session = Depends(get_db)):
    enrollment = db.scalar(select(CourseGroupEnrollment).where(CourseGroupEnrollment.course_id == course_id, CourseGroupEnrollment.group_id == group_id))
    if not enrollment:
        raise HTTPException(status_code=404, detail="Group course assignment not found")
    if enrollment.status == Status.inactive:
        raise HTTPException(status_code=409, detail="Group is not active on this course")
    enrollment.status = Status.inactive
    db.commit()
    return {"status": "removed"}


@app.post("/admin/courses/{course_id}/modules", response_model=CourseDetailOut)
def admin_create_module(course_id: str, payload: ModuleIn, _: User = Depends(require_role(UserRole.admin)), db: Session = Depends(get_db)):
    course = db.get(Course, course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    db.add(Module(course_id=course_id, **payload.model_dump()))
    db.commit()
    course = db.scalar(course_query().where(Course.id == course_id))
    return serialize_course_detail(course)


@app.post("/admin/modules/{module_id}/lectures", response_model=LectureOut)
def admin_create_lecture(module_id: str, payload: LectureIn, _: User = Depends(require_role(UserRole.admin)), db: Session = Depends(get_db)):
    if not db.get(Module, module_id):
        raise HTTPException(status_code=404, detail="Module not found")
    lecture = Lecture(module_id=module_id, **payload.model_dump())
    db.add(lecture)
    db.commit()
    db.refresh(lecture)
    return lecture


@app.get("/student/courses", response_model=list[CourseOut])
def list_student_courses(user: User = Depends(require_role(UserRole.student)), db: Session = Depends(get_db)):
    return [serialize_course(course, progress=33) for course in student_courses(db, user)]


@app.get("/student/courses/{course_id}", response_model=CourseDetailOut)
def student_course_detail(course_id: str, user: User = Depends(require_role(UserRole.student)), db: Session = Depends(get_db)):
    course = ensure_student_course_access(db, user, course_id)
    return serialize_course_detail(course, progress=33)


@app.get("/teacher/courses", response_model=list[CourseOut])
def list_teacher_courses(user: User = Depends(require_role(UserRole.teacher)), db: Session = Depends(get_db)):
    courses = db.scalars(course_query().join(CourseTeacher).where(CourseTeacher.teacher_id == user.id).order_by(Course.id))
    return [serialize_course(course) for course in courses]


@app.get("/teacher/courses/{course_id}", response_model=TeacherCourseOut)
def teacher_get_course(course_id: str, user: User = Depends(require_role(UserRole.teacher)), db: Session = Depends(get_db)):
    course = ensure_teacher_course_access(db, user, course_id)
    return teacher_course_detail(db, course)


@app.post("/teacher/courses/{course_id}/modules", response_model=TeacherCourseOut)
def teacher_create_module(course_id: str, payload: ModuleIn, user: User = Depends(require_role(UserRole.teacher)), db: Session = Depends(get_db)):
    course = ensure_teacher_course_access(db, user, course_id)
    db.add(Module(course_id=course.id, **payload.model_dump()))
    db.commit()
    course = ensure_teacher_course_access(db, user, course_id)
    return teacher_course_detail(db, course)


@app.post("/teacher/modules/{module_id}/lectures", response_model=LectureOut)
def teacher_create_lecture(module_id: str, payload: LectureIn, user: User = Depends(require_role(UserRole.teacher)), db: Session = Depends(get_db)):
    module = db.get(Module, module_id)
    if not module:
        raise HTTPException(status_code=404, detail="Module not found")
    ensure_teacher_course_access(db, user, module.course_id)
    lecture = Lecture(module_id=module_id, **payload.model_dump())
    db.add(lecture)
    db.commit()
    db.refresh(lecture)
    return lecture
