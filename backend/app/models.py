import enum
import uuid
from datetime import datetime

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def uuid_pk() -> str:
    return str(uuid.uuid4())


class UserRole(str, enum.Enum):
    admin = "admin"
    teacher = "teacher"
    student = "student"


class Status(str, enum.Enum):
    active = "active"
    inactive = "inactive"


class OtpStatus(str, enum.Enum):
    pending = "pending"
    verified = "verified"
    expired = "expired"


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_pk)
    role: Mapped[UserRole] = mapped_column(Enum(UserRole), index=True)
    name: Mapped[str] = mapped_column(String(160))
    email: Mapped[str | None] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str | None] = mapped_column(String(255))
    phone_number: Mapped[str | None] = mapped_column(String(32), unique=True, index=True)
    locale: Mapped[str] = mapped_column(String(8), default="ru")
    status: Mapped[Status] = mapped_column(Enum(Status), default=Status.active)
    must_change_password: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    group_memberships: Mapped[list["GroupMember"]] = relationship(back_populates="student")
    group_teacher_assignments: Mapped[list["GroupTeacher"]] = relationship(back_populates="teacher")
    teaching_assignments: Mapped[list["CourseTeacher"]] = relationship(back_populates="teacher")


class Group(Base):
    __tablename__ = "groups"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_pk)
    name: Mapped[str] = mapped_column(String(160), unique=True)
    description: Mapped[str | None] = mapped_column(Text)
    status: Mapped[Status] = mapped_column(Enum(Status), default=Status.active)

    members: Mapped[list["GroupMember"]] = relationship(back_populates="group", cascade="all, delete-orphan")
    teachers: Mapped[list["GroupTeacher"]] = relationship(back_populates="group", cascade="all, delete-orphan")
    enrollments: Mapped[list["CourseGroupEnrollment"]] = relationship(back_populates="group", cascade="all, delete-orphan")


class GroupMember(Base):
    __tablename__ = "group_members"
    __table_args__ = (UniqueConstraint("group_id", "student_id", name="uq_group_student"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_pk)
    group_id: Mapped[str] = mapped_column(String(36), ForeignKey("groups.id", ondelete="CASCADE"))
    student_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"))
    status: Mapped[Status] = mapped_column(Enum(Status), default=Status.active)
    joined_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    group: Mapped[Group] = relationship(back_populates="members")
    student: Mapped[User] = relationship(back_populates="group_memberships")


class GroupTeacher(Base):
    __tablename__ = "group_teachers"
    __table_args__ = (UniqueConstraint("group_id", "teacher_id", name="uq_group_teacher"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_pk)
    group_id: Mapped[str] = mapped_column(String(36), ForeignKey("groups.id", ondelete="CASCADE"))
    teacher_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"))
    status: Mapped[Status] = mapped_column(Enum(Status), default=Status.active)
    assigned_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    group: Mapped[Group] = relationship(back_populates="teachers")
    teacher: Mapped[User] = relationship(back_populates="group_teacher_assignments")


class Course(Base):
    __tablename__ = "courses"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_pk)
    title: Mapped[str] = mapped_column(String(220))
    description: Mapped[str | None] = mapped_column(Text)
    level: Mapped[str] = mapped_column(String(80), default="Beginner")
    language: Mapped[str] = mapped_column(String(16), default="ru")
    cover_image: Mapped[str | None] = mapped_column(String(500))
    duration_minutes: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[Status] = mapped_column(Enum(Status), default=Status.active)

    teachers: Mapped[list["CourseTeacher"]] = relationship(back_populates="course", cascade="all, delete-orphan")
    modules: Mapped[list["Module"]] = relationship(back_populates="course", cascade="all, delete-orphan", order_by="Module.position")
    group_enrollments: Mapped[list["CourseGroupEnrollment"]] = relationship(back_populates="course", cascade="all, delete-orphan")


class CourseTeacher(Base):
    __tablename__ = "course_teachers"
    __table_args__ = (UniqueConstraint("course_id", "teacher_id", name="uq_course_teacher"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_pk)
    course_id: Mapped[str] = mapped_column(String(36), ForeignKey("courses.id", ondelete="CASCADE"))
    teacher_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"))

    course: Mapped[Course] = relationship(back_populates="teachers")
    teacher: Mapped[User] = relationship(back_populates="teaching_assignments")


class CourseGroupEnrollment(Base):
    __tablename__ = "course_group_enrollments"
    __table_args__ = (UniqueConstraint("course_id", "group_id", name="uq_course_group"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_pk)
    course_id: Mapped[str] = mapped_column(String(36), ForeignKey("courses.id", ondelete="CASCADE"))
    group_id: Mapped[str] = mapped_column(String(36), ForeignKey("groups.id", ondelete="CASCADE"))
    status: Mapped[Status] = mapped_column(Enum(Status), default=Status.active)
    enrolled_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    course: Mapped[Course] = relationship(back_populates="group_enrollments")
    group: Mapped[Group] = relationship(back_populates="enrollments")


class Module(Base):
    __tablename__ = "modules"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_pk)
    course_id: Mapped[str] = mapped_column(String(36), ForeignKey("courses.id", ondelete="CASCADE"))
    title: Mapped[str] = mapped_column(String(220))
    position: Mapped[int] = mapped_column(Integer, default=1)

    course: Mapped[Course] = relationship(back_populates="modules")
    lectures: Mapped[list["Lecture"]] = relationship(back_populates="module", cascade="all, delete-orphan", order_by="Lecture.position")


class Lecture(Base):
    __tablename__ = "lectures"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_pk)
    module_id: Mapped[str] = mapped_column(String(36), ForeignKey("modules.id", ondelete="CASCADE"))
    title: Mapped[str] = mapped_column(String(220))
    description: Mapped[str | None] = mapped_column(Text)
    duration_minutes: Mapped[int] = mapped_column(Integer, default=0)
    position: Mapped[int] = mapped_column(Integer, default=1)
    video_url: Mapped[str | None] = mapped_column(String(500))
    video_asset_id: Mapped[str | None] = mapped_column(String(160))

    module: Mapped[Module] = relationship(back_populates="lectures")


class TelegramOtp(Base):
    __tablename__ = "telegram_otps"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid_pk)
    phone_number: Mapped[str] = mapped_column(String(32), index=True)
    code_hash: Mapped[str] = mapped_column(String(255))
    status: Mapped[OtpStatus] = mapped_column(Enum(OtpStatus), default=OtpStatus.pending)
    expires_at: Mapped[datetime] = mapped_column(DateTime)
    attempts: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
