from datetime import datetime
from pydantic import BaseModel, EmailStr

from app.models import Status, UserRole


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    must_change_password: bool
    user: "UserOut"


class UserOut(BaseModel):
    id: str
    role: UserRole
    name: str
    email: str | None
    phone_number: str | None
    locale: str
    status: Status
    must_change_password: bool

    class Config:
        from_attributes = True


class UserCreate(BaseModel):
    role: UserRole
    name: str
    email: EmailStr | None = None
    phone_number: str | None = None
    locale: str = "ru"


class UserCreateOut(BaseModel):
    user: UserOut
    temporary_password: str | None = None


class LoginEmailIn(BaseModel):
    email: EmailStr
    password: str


class ChangePasswordIn(BaseModel):
    current_password: str
    new_password: str


class TelegramRequestIn(BaseModel):
    phone_number: str


class TelegramRequestOut(BaseModel):
    message: str
    debug_code: str | None = None


class TelegramVerifyIn(BaseModel):
    phone_number: str
    code: str


class GroupIn(BaseModel):
    name: str
    description: str | None = None
    status: Status = Status.active


class GroupOut(GroupIn):
    id: str
    student_count: int = 0

    class Config:
        from_attributes = True


class GroupMemberIn(BaseModel):
    student_id: str


class GroupTeacherIn(BaseModel):
    teacher_id: str


class UserGroupOut(BaseModel):
    id: str
    name: str
    status: Status


class UserDetailOut(UserOut):
    groups: list[UserGroupOut] = []


class GroupCourseOut(BaseModel):
    id: str
    title: str
    status: Status


class GroupDetailOut(GroupOut):
    members: list[UserOut] = []
    teachers: list[UserOut] = []
    courses: list[GroupCourseOut] = []


class CourseIn(BaseModel):
    title: str
    description: str | None = None
    level: str = "Beginner"
    language: str = "ru"
    cover_image: str | None = None
    duration_minutes: int = 0
    status: Status = Status.active


class CourseOut(CourseIn):
    id: str
    lesson_count: int = 0
    teacher_names: list[str] = []
    progress: int = 0

    class Config:
        from_attributes = True


class ModuleIn(BaseModel):
    title: str
    position: int = 1


class ModuleOut(ModuleIn):
    id: str
    lectures: list["LectureOut"] = []

    class Config:
        from_attributes = True


class LectureIn(BaseModel):
    title: str
    description: str | None = None
    duration_minutes: int = 0
    position: int = 1
    video_url: str | None = None


class LectureOut(LectureIn):
    id: str

    class Config:
        from_attributes = True


class CourseDetailOut(CourseOut):
    modules: list[ModuleOut] = []
    instructors: list[UserOut] = []


class TeacherAssignIn(BaseModel):
    teacher_id: str


class GroupEnrollIn(BaseModel):
    group_id: str
    status: Status = Status.active


class EnrolledGroupOut(BaseModel):
    id: str
    name: str
    status: Status
    enrolled_at: datetime | None = None


class AdminCourseDetailOut(CourseDetailOut):
    groups: list[EnrolledGroupOut] = []


class TeacherCourseOut(CourseDetailOut):
    groups: list[EnrolledGroupOut] = []
    students: list[UserOut] = []
