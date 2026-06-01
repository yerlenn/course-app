import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  Clock,
  GraduationCap,
  Languages,
  LayoutDashboard,
  ListVideo,
  LogOut,
  Play,
  Plus,
  Search,
  Send,
  Shield,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { BrowserRouter, NavLink, useLocation, useNavigate } from "react-router-dom";

type Role = "admin" | "teacher" | "student";
type Status = "active" | "inactive";

type User = {
  id: string;
  role: Role;
  name: string;
  email: string | null;
  phone_number: string | null;
  locale: "ru" | "en";
  status: Status;
  must_change_password: boolean;
};

type Course = {
  id: string;
  title: string;
  description: string | null;
  level: string;
  language: string;
  cover_image: string | null;
  duration_minutes: number;
  status: Status;
  lesson_count: number;
  teacher_names: string[];
  progress: number;
  modules?: Module[];
  instructors?: User[];
  groups?: { id: string; name: string; status: Status }[];
  students?: User[];
};

type Module = {
  id: string;
  title: string;
  position: number;
  lectures: Lecture[];
};

type Lecture = {
  id: string;
  title: string;
  description: string | null;
  duration_minutes: number;
  position: number;
  video_url: string | null;
};

type Group = {
  id: string;
  name: string;
  description: string | null;
  status: Status;
  student_count: number;
};

type UserDetail = User & {
  groups: { id: string; name: string; status: Status }[];
};

type GroupDetail = Group & {
  members: User[];
  teachers: User[];
  courses: { id: string; title: string; status: Status }[];
};

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8001";

const copy = {
  en: {
    brandRoleAdmin: "Admin",
    brandRoleTeacher: "Teacher",
    brandRoleStudent: "Student",
    operations: "Operations",
    teaching: "Teaching",
    myLearning: "My learning",
    searchPlaceholder: "Search courses, students, groups",
    coursePlatform: "Course platform",
    loginHeroTitle: "Learning spaces for modern schools.",
    loginHeroText: "Structured courses, group access, teacher workspaces, and focused video lessons in one calm interface.",
    phoneNumber: "Phone number",
    otpCode: "OTP code",
    developmentOtp: "Development OTP",
    sendOtp: "Send OTP",
    verifySignIn: "Verify and sign in",
    demo: "Demo",
    courses: "Courses",
    admin: "Admin",
    teacher: "Teacher",
    student: "Student",
    dashboard: "Dashboard",
    users: "Users",
    groups: "Groups",
    courseCatalog: "Course catalog",
    outline: "Course Outline",
    overview: "Overview",
    instructors: "Instructors",
    start: "Start Learning",
    continue: "Continue",
    signIn: "Sign in",
    telegram: "Telegram OTP",
    email: "Email",
    password: "Password",
    create: "Create",
    createUser: "Create user",
    createGroup: "Create group",
    createCourse: "Create course",
    name: "Name",
    role: "Role",
    phone: "Phone",
    status: "Status",
    students: "Students",
    lessons: "Lessons",
    teachers: "Teachers",
    title: "Title",
    level: "Level",
    description: "Description",
    groupBasedAccess: "Group-based access",
    viewDetails: "View details",
    basicInfo: "Basic info",
    assignedGroups: "Groups",
    groupMembers: "Students in group",
    assignedCourses: "Assigned courses",
    assignedTeachers: "Assigned teachers",
    modules: "Modules",
    noData: "No data yet",
    courseTitle: "Course title",
    groupName: "Group name",
    courseSyllabus: "Course syllabus",
    videoPlaceholder: "Video upload placeholder",
    showTranscript: "Show transcript",
    newModuleTitle: "New module title",
    addModule: "Add module",
    enrolledGroups: "Enrolled groups",
    addToGroup: "Add to group",
    addStudent: "Add student",
    assignCourse: "Assign course",
    assignGroup: "Assign group",
    assignTeacher: "Assign teacher",
    remove: "Remove",
    chooseGroup: "Choose group",
    chooseStudent: "Choose student",
    chooseCourse: "Choose course",
    chooseTeacher: "Choose teacher",
    noStudentsInGroup: "No students in this group yet.",
    noCoursesAssigned: "No courses assigned yet.",
    noTeachersAssigned: "No teachers assigned yet.",
    noGroupsAssigned: "No groups assigned yet.",
    noAvailableOptions: "No available options.",
    account: "Account",
    myAccount: "My account",
    logout: "Log out",
    language: "Language",
    changePasswordSoon: "Password change will be added here.",
    hideSyllabus: "Hide syllabus",
    showSyllabus: "Show syllabus",
    back: "Back",
  },
  ru: {
    brandRoleAdmin: "Администратор",
    brandRoleTeacher: "Преподаватель",
    brandRoleStudent: "Студент",
    operations: "Управление",
    teaching: "Преподавание",
    myLearning: "Мое обучение",
    searchPlaceholder: "Поиск курсов, студентов, групп",
    coursePlatform: "Платформа курсов",
    loginHeroTitle: "Современное пространство для обучения.",
    loginHeroText: "Курсы, группы, кабинеты преподавателей и видеоуроки в одном спокойном интерфейсе.",
    phoneNumber: "Номер телефона",
    otpCode: "Код OTP",
    developmentOtp: "Тестовый OTP",
    sendOtp: "Отправить OTP",
    verifySignIn: "Подтвердить и войти",
    demo: "Демо",
    courses: "Курсы",
    admin: "Админ",
    teacher: "Учитель",
    student: "Студент",
    dashboard: "Панель",
    users: "Пользователи",
    groups: "Группы",
    courseCatalog: "Каталог курсов",
    outline: "Программа курса",
    overview: "Обзор",
    instructors: "Преподаватели",
    start: "Начать обучение",
    continue: "Продолжить",
    signIn: "Войти",
    telegram: "Telegram OTP",
    email: "Email",
    password: "Пароль",
    create: "Создать",
    createUser: "Создать пользователя",
    createGroup: "Создать группу",
    createCourse: "Создать курс",
    name: "Имя",
    role: "Роль",
    phone: "Телефон",
    status: "Статус",
    students: "Студенты",
    lessons: "Уроки",
    teachers: "Преподаватели",
    title: "Название",
    level: "Уровень",
    description: "Описание",
    groupBasedAccess: "Доступ через группы",
    viewDetails: "Подробнее",
    basicInfo: "Основная информация",
    assignedGroups: "Группы",
    groupMembers: "Студенты в группе",
    assignedCourses: "Назначенные курсы",
    assignedTeachers: "Назначенные преподаватели",
    modules: "Модули",
    noData: "Пока нет данных",
    courseTitle: "Название курса",
    groupName: "Название группы",
    courseSyllabus: "Программа курса",
    videoPlaceholder: "Здесь будет видео",
    showTranscript: "Показать транскрипт",
    newModuleTitle: "Название нового модуля",
    addModule: "Добавить модуль",
    enrolledGroups: "Назначенные группы",
    addToGroup: "Добавить в группу",
    addStudent: "Добавить студента",
    assignCourse: "Назначить курс",
    assignGroup: "Назначить группу",
    assignTeacher: "Назначить преподавателя",
    remove: "Удалить",
    chooseGroup: "Выберите группу",
    chooseStudent: "Выберите студента",
    chooseCourse: "Выберите курс",
    chooseTeacher: "Выберите преподавателя",
    noStudentsInGroup: "В этой группе пока нет студентов.",
    noCoursesAssigned: "Курсы пока не назначены.",
    noTeachersAssigned: "Преподаватели пока не назначены.",
    noGroupsAssigned: "Группы пока не назначены.",
    noAvailableOptions: "Нет доступных вариантов.",
    account: "Аккаунт",
    myAccount: "Мой аккаунт",
    logout: "Выйти",
    language: "Язык",
    changePasswordSoon: "Смена пароля будет добавлена здесь.",
    hideSyllabus: "Скрыть программу",
    showSyllabus: "Показать программу",
    back: "Назад",
  },
};

function api<T>(path: string, token?: string | null, options: RequestInit = {}): Promise<T> {
  return fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  }).then(async (response) => {
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw new Error(body.detail ?? "Request failed");
    }
    if (response.status === 204) return undefined as T;
    const text = await response.text();
    return (text ? JSON.parse(text) : undefined) as T;
  });
}

function minutesLabel(minutes: number) {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

function roleText(role: Role, t: (typeof copy)["en"]) {
  if (role === "admin") return t.admin;
  if (role === "teacher") return t.teacher;
  return t.student;
}

function statusText(status: Status, locale: "ru" | "en") {
  if (locale === "ru") return status === "active" ? "активен" : "неактивен";
  return status === "active" ? "active" : "inactive";
}

function App() {
  return (
    <BrowserRouter>
      <AppRoot />
    </BrowserRouter>
  );
}

function defaultPathForRole(role: Role) {
  if (role === "admin") return "/admin/users";
  if (role === "teacher") return "/teacher/courses";
  return "/student/courses";
}

function routeFromPath(pathname: string, role?: Role): { page: string; id?: string; lectureId?: string } {
  const parts = pathname.split("/").filter(Boolean);
  if (parts[0] === "student" && parts[1] === "courses") {
    if (parts[2] && parts[3] === "lectures" && parts[4]) return { page: "lecture", id: parts[2], lectureId: parts[4] };
    if (parts[2]) return { page: "course", id: parts[2] };
    return { page: "dashboard" };
  }
  if (parts[0] === "teacher" && parts[1] === "courses") {
    if (parts[2]) return { page: "teacher-course", id: parts[2] };
    return { page: "dashboard" };
  }
  if (parts[0] === "admin") {
    const id = parts[2];
    if (parts[1] === "groups") return { page: "admin-groups", id };
    if (parts[1] === "courses") return { page: "admin-courses", id };
    return { page: "admin-users", id };
  }
  return role === "admin" ? { page: "admin-users" } : { page: "dashboard" };
}

function pathFromRoute(route: { page: string; id?: string; lectureId?: string }, role: Role) {
  if (route.page === "course" && route.id) return `/student/courses/${route.id}`;
  if (route.page === "lecture" && route.id && route.lectureId) return `/student/courses/${route.id}/lectures/${route.lectureId}`;
  if (route.page === "teacher-course" && route.id) return `/teacher/courses/${route.id}`;
  if (route.page === "admin-groups") return route.id ? `/admin/groups/${route.id}` : "/admin/groups";
  if (route.page === "admin-courses") return route.id ? `/admin/courses/${route.id}` : "/admin/courses";
  if (route.page === "admin-users") return route.id ? `/admin/users/${route.id}` : "/admin/users";
  return defaultPathForRole(role);
}

function pathAllowedForRole(pathname: string, role: Role) {
  if (pathname === "/" || pathname === "/login") return true;
  if (role === "admin") return pathname.startsWith("/admin");
  if (role === "teacher") return pathname.startsWith("/teacher");
  return pathname.startsWith("/student");
}

function AppRoot() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [user, setUser] = useState<User | null>(null);
  const [locale, setLocale] = useState<"ru" | "en">("ru");
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const t = copy[locale];
  const route = routeFromPath(location.pathname, user?.role);
  const activePage = user?.role === "admin" && route.page === "dashboard" ? "admin-users" : route.page;

  function setRoute(nextRoute: { page: string; id?: string; lectureId?: string }) {
    if (!user) return;
    navigate(pathFromRoute(nextRoute, user.role));
  }

  useEffect(() => {
    if (!token) return;
    api<User>("/auth/me", token)
      .then((me) => {
        setUser(me);
        setLocale(me.locale === "en" ? "en" : "ru");
        if (location.pathname === "/" || location.pathname === "/login") {
          navigate(defaultPathForRole(me.role), { replace: true });
        }
      })
      .catch(() => {
        localStorage.removeItem("token");
        setToken(null);
        navigate("/login", { replace: true });
      });
  }, [token]);

  useEffect(() => {
    if (!user) return;
    if (!pathAllowedForRole(location.pathname, user.role)) {
      navigate(defaultPathForRole(user.role), { replace: true });
    }
  }, [location.pathname, navigate, user]);

  useEffect(() => {
    if (!accountOpen) return;
    function handlePointer(event: MouseEvent) {
      if (accountRef.current && !accountRef.current.contains(event.target as Node)) setAccountOpen(false);
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setAccountOpen(false);
    }
    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [accountOpen]);

  function logout() {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
    setAccountOpen(false);
    setAccountModalOpen(false);
    navigate("/login", { replace: true });
  }

  if (!token || !user) {
    return (
      <LoginScreen
        locale={locale}
        setLocale={setLocale}
        onLogin={(newToken, loggedUser) => {
          localStorage.setItem("token", newToken);
          setToken(newToken);
          setUser(loggedUser);
          setAccountOpen(false);
          setAccountModalOpen(false);
          setLocale(loggedUser.locale === "en" ? "en" : "ru");
          const currentPath = window.location.pathname;
          if (currentPath === "/" || currentPath === "/login") {
            navigate(defaultPathForRole(loggedUser.role), { replace: true });
          }
        }}
      />
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <GraduationCap size={20} />
          </div>
        </div>
        {user.role !== "admin" && (
          <NavLink className={({ isActive }) => (isActive || activePage === "dashboard" ? "nav-item active" : "nav-item")} to={defaultPathForRole(user.role)}>
            <LayoutDashboard size={24} /> <span>{t.dashboard}</span>
          </NavLink>
        )}
        {user.role === "admin" && (
          <>
            <NavLink className={({ isActive }) => (isActive ? "nav-item active" : "nav-item")} to="/admin/users">
              <Users size={24} /> <span>{t.users}</span>
            </NavLink>
            <NavLink className={({ isActive }) => (isActive ? "nav-item active" : "nav-item")} to="/admin/groups">
              <Shield size={24} /> <span>{t.groups}</span>
            </NavLink>
            <NavLink className={({ isActive }) => (isActive ? "nav-item active" : "nav-item")} to="/admin/courses">
              <BookOpen size={24} /> <span>{t.courses}</span>
            </NavLink>
          </>
        )}
        <div className="sidebar-footer" ref={accountRef}>
          <button className="account-button" onClick={() => setAccountOpen((value) => !value)} aria-label={t.account}>
            {user.name.charAt(0).toUpperCase()}
          </button>
          {accountOpen && (
            <div className="account-menu">
              <div className="account-menu-head">
                <UserCircle size={34} />
                <div>
                  <strong>{user.name}</strong>
                  <span>{roleText(user.role, t)}</span>
                  <small>{user.email ?? user.phone_number}</small>
                </div>
              </div>
              <button onClick={() => setLocale(locale === "ru" ? "en" : "ru")}>
                <Languages size={17} /> <span>{t.language}: {locale.toUpperCase()}</span>
              </button>
              <button onClick={() => { setAccountModalOpen(true); setAccountOpen(false); }}>
                <UserCircle size={17} /> <span>{t.myAccount}</span>
              </button>
              <button onClick={logout}>
                <LogOut size={17} /> <span>{t.logout}</span>
              </button>
            </div>
          )}
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div>
            <span className="eyebrow">{user.role === "admin" ? t.admin : t.courses}</span>
            <h1>{user.role === "admin" ? t.operations : user.role === "teacher" ? t.teaching : t.myLearning}</h1>
          </div>
          <div className="search">
            <Search size={18} />
            <span>{t.searchPlaceholder}</span>
          </div>
        </header>
        {user.role === "student" && (
          <StudentApp token={token} route={route} setRoute={setRoute} t={t} />
        )}
        {user.role === "teacher" && <TeacherApp token={token} route={route} setRoute={setRoute} t={t} />}
        {user.role === "admin" && <AdminApp token={token} route={{ ...route, page: activePage }} setRoute={setRoute} t={t} locale={locale} />}
      </main>
      {accountModalOpen && (
        <Modal title={t.myAccount} onClose={() => setAccountModalOpen(false)}>
          <AccountDetail user={user} t={t} locale={locale} />
        </Modal>
      )}
    </div>
  );
}

function LoginScreen({
  locale,
  setLocale,
  onLogin,
}: {
  locale: "ru" | "en";
  setLocale: (locale: "ru" | "en") => void;
  onLogin: (token: string, user: User) => void;
}) {
  const t = copy[locale];
  const [mode, setMode] = useState<"email" | "telegram">("email");
  const [email, setEmail] = useState("student@example.com");
  const [password, setPassword] = useState("student12345");
  const [phone, setPhone] = useState("+77000000003");
  const [code, setCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [debugCode, setDebugCode] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function submitEmail(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const result = await api<{ access_token: string; user: User }>("/auth/login/email", null, {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      onLogin(result.access_token, result.user);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function requestOtp() {
    setError("");
    try {
      const result = await api<{ debug_code?: string }>("/auth/login/telegram/request-otp", null, {
        method: "POST",
        body: JSON.stringify({ phone_number: phone }),
      });
      setOtpSent(true);
      setDebugCode(result.debug_code ?? null);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function verifyOtp(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const result = await api<{ access_token: string; user: User }>("/auth/login/telegram/verify-otp", null, {
        method: "POST",
        body: JSON.stringify({ phone_number: phone, code }),
      });
      onLogin(result.access_token, result.user);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="login-page">
      <section className="login-hero">
        <span className="eyebrow">{t.coursePlatform}</span>
        <h1>{t.loginHeroTitle}</h1>
        <p>{t.loginHeroText}</p>
      </section>
      <section className="login-card">
        <div className="login-card-head">
          <h2>{t.signIn}</h2>
          <button className="ghost-button" onClick={() => setLocale(locale === "ru" ? "en" : "ru")}>
            {locale.toUpperCase()}
          </button>
        </div>
        <div className="segmented">
          <button className={mode === "email" ? "selected" : ""} onClick={() => setMode("email")}>
            {t.email}
          </button>
          <button className={mode === "telegram" ? "selected" : ""} onClick={() => setMode("telegram")}>
            {t.telegram}
          </button>
        </div>
        {mode === "email" ? (
          <form onSubmit={submitEmail} className="form-stack">
            <label>
              {t.email}
              <input value={email} onChange={(event) => setEmail(event.target.value)} />
            </label>
            <label>
              {t.password}
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
            </label>
            <button className="primary-button">{t.signIn}</button>
          </form>
        ) : (
          <form onSubmit={verifyOtp} className="form-stack">
            <label>
              {t.phoneNumber}
              <input value={phone} onChange={(event) => setPhone(event.target.value)} />
            </label>
            {otpSent && (
              <label>
                {t.otpCode}
                <input value={code} onChange={(event) => setCode(event.target.value)} />
              </label>
            )}
            {debugCode && <div className="notice">{t.developmentOtp}: {debugCode}</div>}
            <button type="button" className="secondary-button" onClick={requestOtp}>
              <Send size={16} /> {t.sendOtp}
            </button>
            <button className="primary-button" disabled={!otpSent}>
              {t.verifySignIn}
            </button>
          </form>
        )}
        {error && <div className="error">{error}</div>}
        <div className="demo-logins">{t.demo}: admin@example.com, teacher@example.com, student@example.com</div>
      </section>
    </div>
  );
}

function StudentApp({
  token,
  route,
  setRoute,
  t,
}: {
  token: string;
  route: { page: string; id?: string; lectureId?: string };
  setRoute: (route: { page: string; id?: string; lectureId?: string }) => void;
  t: (typeof copy)["en"];
}) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [course, setCourse] = useState<Course | null>(null);

  useEffect(() => {
    api<Course[]>("/student/courses", token).then(setCourses);
  }, [token]);

  useEffect(() => {
    if ((route.page === "course" || route.page === "lecture") && route.id) {
      api<Course>(`/student/courses/${route.id}`, token).then(setCourse);
    }
  }, [route, token]);

  if (route.page === "lecture" && course) {
    const lecture = course.modules?.flatMap((module) => module.lectures).find((item) => item.id === route.lectureId);
    return <LecturePlayer course={course} lecture={lecture} setRoute={setRoute} t={t} />;
  }

  if (route.page === "course" && course) {
    return <CourseDetail course={course} setRoute={setRoute} t={t} />;
  }

  return (
    <div className="content">
      <div className="section-title">
        <div>
          <span className="eyebrow">{t.groupBasedAccess}</span>
          <h2>{t.courses}</h2>
        </div>
      </div>
      <div className="course-grid">
        {courses.map((courseItem) => (
          <CourseCard key={courseItem.id} course={courseItem} t={t} onOpen={() => setRoute({ page: "course", id: courseItem.id })} />
        ))}
      </div>
    </div>
  );
}

function CourseCard({ course, t, onOpen }: { course: Course; t: (typeof copy)["en"]; onOpen: () => void }) {
  return (
    <article className="course-card">
      <div className="course-art" style={{ background: course.cover_image ?? "linear-gradient(135deg, #fef2f2, #eff6ff)" }}>
        <BookOpen />
      </div>
      <div className="course-body">
        <span className="pill">{course.level}</span>
        <h3>{course.title}</h3>
        <p>{course.description}</p>
        <div className="course-meta">
          <span>
            <ListVideo size={16} /> {course.lesson_count} {t.lessons.toLowerCase()}
          </span>
          <span>
            <Clock size={16} /> {minutesLabel(course.duration_minutes)}
          </span>
        </div>
        <div className="progress-bar">
          <span style={{ width: `${course.progress}%` }} />
        </div>
        <button className="primary-button" onClick={onOpen}>
          {course.progress ? t.continue : t.start}
        </button>
      </div>
    </article>
  );
}

function CourseDetail({
  course,
  setRoute,
  t,
}: {
  course: Course;
  setRoute: (route: { page: string; id?: string; lectureId?: string }) => void;
  t: (typeof copy)["en"];
}) {
  const firstLecture = course.modules?.[0]?.lectures?.[0];
  return (
    <div className="course-detail">
      <section className="course-main">
        <h2>{course.title}</h2>
        <div className="course-overview-strip">
          <p className="lead">{course.description}</p>
          <div className="instructor-strip">
            <strong>{t.instructors}</strong>
            <span>{course.teacher_names.join(", ") || t.noData}</span>
          </div>
        </div>
        <div className="section-title compact-section-title">
          <div>
            <span className="eyebrow">{t.outline}</span>
            <h3>{t.outline}</h3>
          </div>
        </div>
        <div className="module-list">
          {course.modules?.map((module) => (
            <details key={module.id} open className="module-card">
              <summary>
                <span>{module.title}</span>
                <ChevronDown size={18} />
              </summary>
              {module.lectures.map((lecture) => (
                <button
                  key={lecture.id}
                  className="lecture-row"
                  onClick={() => setRoute({ page: "lecture", id: course.id, lectureId: lecture.id })}
                >
                  <Play size={15} />
                  <span>{lecture.title}</span>
                  <small>{minutesLabel(lecture.duration_minutes)}</small>
                </button>
              ))}
            </details>
          ))}
        </div>
      </section>
      <aside className="summary-card">
        <h3>{course.title}</h3>
        <span>
          <GraduationCap size={18} /> {course.level}
        </span>
        <span>
          <Clock size={18} /> {minutesLabel(course.duration_minutes)}
        </span>
        <span>
          <ListVideo size={18} /> {course.lesson_count} {t.lessons.toLowerCase()}
        </span>
        <span>
          <Users size={18} /> {course.teacher_names.join(", ")}
        </span>
        <button className="primary-button" onClick={() => firstLecture && setRoute({ page: "lecture", id: course.id, lectureId: firstLecture.id })}>
          {t.start}
        </button>
      </aside>
    </div>
  );
}

function LecturePlayer({
  course,
  lecture,
  setRoute,
  t,
}: {
  course: Course;
  lecture?: Lecture;
  setRoute: (route: { page: string; id?: string; lectureId?: string }) => void;
  t: (typeof copy)["en"];
}) {
  const [syllabusOpen, setSyllabusOpen] = useState(true);
  return (
    <div className={syllabusOpen ? "learning-layout" : "learning-layout syllabus-collapsed"}>
      {syllabusOpen && (
        <aside className="syllabus">
          <button className="ghost-button" onClick={() => setRoute({ page: "course", id: course.id })}>
            {t.courseSyllabus}
          </button>
          {course.modules?.map((module) => (
            <div key={module.id} className="syllabus-module">
              <h3>{module.title}</h3>
              {module.lectures.map((item) => (
                <button key={item.id} className={lecture?.id === item.id ? "active lecture-link" : "lecture-link"} onClick={() => setRoute({ page: "lecture", id: course.id, lectureId: item.id })}>
                  <Play size={14} /> {item.title}
                </button>
              ))}
            </div>
          ))}
        </aside>
      )}
      <section className="player-area">
        <div className="lecture-head">
          <div>
            <div className="breadcrumb">{course.title}</div>
            <h2>{lecture?.title}</h2>
          </div>
          <button className="secondary-button" onClick={() => setSyllabusOpen((value) => !value)}>
            <ListVideo size={16} /> {syllabusOpen ? t.hideSyllabus : t.showSyllabus}
          </button>
        </div>
        <div className="video-placeholder">
          <div className="play-orb">
            <Play fill="currentColor" />
          </div>
          <span>{t.videoPlaceholder}</span>
        </div>
      </section>
    </div>
  );
}

function TeacherApp({ token, route, setRoute, t }: { token: string; route: { page: string; id?: string }; setRoute: (route: { page: string; id?: string }) => void; t: (typeof copy)["en"] }) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [course, setCourse] = useState<Course | null>(null);
  const [moduleTitle, setModuleTitle] = useState("");

  useEffect(() => {
    api<Course[]>("/teacher/courses", token).then(setCourses);
  }, [token]);
  useEffect(() => {
    if (route.page === "teacher-course" && route.id) api<Course>(`/teacher/courses/${route.id}`, token).then(setCourse);
  }, [route, token]);

  async function addModule(event: FormEvent) {
    event.preventDefault();
    if (!course || !moduleTitle) return;
    const updated = await api<Course>(`/teacher/courses/${course.id}/modules`, token, {
      method: "POST",
      body: JSON.stringify({ title: moduleTitle, position: (course.modules?.length ?? 0) + 1 }),
    });
    setCourse(updated);
    setModuleTitle("");
  }

  if (route.page === "teacher-course" && course) {
    return (
      <div className="content two-column">
        <section>
          <h2>{course.title}</h2>
          <form className="inline-form" onSubmit={addModule}>
            <input placeholder={t.newModuleTitle} value={moduleTitle} onChange={(event) => setModuleTitle(event.target.value)} />
            <button className="primary-button">
              <Plus size={16} /> {t.addModule}
            </button>
          </form>
          <div className="module-list">{course.modules?.map((module) => <div className="module-card" key={module.id}><summary>{module.title}</summary></div>)}</div>
        </section>
        <aside className="summary-card">
          <h3>{t.enrolledGroups}</h3>
          {course.groups?.map((group) => <span key={group.id}>{group.name}</span>)}
          <h3>{t.students}</h3>
          {course.students?.map((student) => <span key={student.id}>{student.name}</span>)}
        </aside>
      </div>
    );
  }

  return (
    <div className="content">
      <div className="course-grid">{courses.map((courseItem) => <CourseCard key={courseItem.id} course={courseItem} t={t} onOpen={() => setRoute({ page: "teacher-course", id: courseItem.id })} />)}</div>
    </div>
  );
}

function AdminApp({
  token,
  route,
  setRoute,
  t,
  locale,
}: {
  token: string;
  route: { page: string; id?: string };
  setRoute: (route: { page: string; id?: string }) => void;
  t: (typeof copy)["en"];
  locale: "ru" | "en";
}) {
  const [users, setUsers] = useState<User[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [newUser, setNewUser] = useState({ name: "", email: "", phone_number: "", role: "student" as Role });
  const [newGroup, setNewGroup] = useState({ name: "", description: "" });
  const [newCourse, setNewCourse] = useState({ title: "", description: "", level: "Beginner" });
  const [createModal, setCreateModal] = useState<"user" | "group" | "course" | null>(null);
  const [detailModal, setDetailModal] = useState<
    | { kind: "user"; data: UserDetail }
    | { kind: "group"; data: GroupDetail }
    | { kind: "course"; data: Course }
    | null
  >(null);
  const teachers = useMemo(() => users.filter((user) => user.role === "teacher"), [users]);
  const students = useMemo(() => users.filter((user) => user.role === "student"), [users]);

  function refresh() {
    api<User[]>("/admin/users", token).then(setUsers);
    api<Group[]>("/admin/groups", token).then(setGroups);
    api<Course[]>("/admin/courses", token).then(setCourses);
  }

  useEffect(refresh, [token]);

  useEffect(() => {
    let cancelled = false;

    async function loadDetail() {
      if (!route.id) {
        setDetailModal(null);
        return;
      }

      if (route.page === "admin-users") {
        const detail = await api<UserDetail>(`/admin/users/${route.id}`, token);
        if (!cancelled) setDetailModal({ kind: "user", data: detail });
      }
      if (route.page === "admin-groups") {
        const detail = await api<GroupDetail>(`/admin/groups/${route.id}`, token);
        if (!cancelled) setDetailModal({ kind: "group", data: detail });
      }
      if (route.page === "admin-courses") {
        const detail = await api<Course>(`/admin/courses/${route.id}`, token);
        if (!cancelled) setDetailModal({ kind: "course", data: detail });
      }
    }

    loadDetail().catch(() => {
      if (!cancelled) setDetailModal(null);
    });
    return () => {
      cancelled = true;
    };
  }, [route.page, route.id, token]);

  async function refreshUserDetail(userId: string) {
    const detail = await api<UserDetail>(`/admin/users/${userId}`, token);
    setDetailModal({ kind: "user", data: detail });
    refresh();
  }

  async function refreshGroupDetail(groupId: string) {
    const detail = await api<GroupDetail>(`/admin/groups/${groupId}`, token);
    setDetailModal({ kind: "group", data: detail });
    refresh();
  }

  async function refreshCourseDetail(courseId: string) {
    const detail = await api<Course>(`/admin/courses/${courseId}`, token);
    setDetailModal({ kind: "course", data: detail });
    refresh();
  }

  async function createUser(event: FormEvent) {
    event.preventDefault();
    await api("/admin/users", token, { method: "POST", body: JSON.stringify(newUser) });
    setNewUser({ name: "", email: "", phone_number: "", role: "student" });
    setCreateModal(null);
    refresh();
  }

  async function createGroup(event: FormEvent) {
    event.preventDefault();
    await api("/admin/groups", token, { method: "POST", body: JSON.stringify(newGroup) });
    setNewGroup({ name: "", description: "" });
    setCreateModal(null);
    refresh();
  }

  async function createCourse(event: FormEvent) {
    event.preventDefault();
    await api("/admin/courses", token, { method: "POST", body: JSON.stringify(newCourse) });
    setNewCourse({ title: "", description: "", level: "Beginner" });
    setCreateModal(null);
    refresh();
  }

  const page = route.page;
  const closeDetail = () => setRoute({ page });
  const userDetailOpen = detailModal?.kind === "user" && page === "admin-users";

  if (page === "admin-groups" && route.id) {
    return (
      <div className="content admin-content">
        <AdminDetailPage title={detailModal?.kind === "group" ? detailModal.data.name : t.groups} backLabel={t.back} onBack={() => setRoute({ page: "admin-groups" })}>
          {detailModal?.kind === "group" ? (
            <GroupDetailView
              group={detailModal.data}
              students={students}
              teachers={teachers}
              courses={courses}
              token={token}
              t={t}
              locale={locale}
              onRefresh={() => refreshGroupDetail(detailModal.data.id)}
            />
          ) : (
            <p className="muted">{t.noData}</p>
          )}
        </AdminDetailPage>
      </div>
    );
  }

  if (page === "admin-courses" && route.id) {
    return (
      <div className="content admin-content">
        <AdminDetailPage title={detailModal?.kind === "course" ? detailModal.data.title : t.courseCatalog} backLabel={t.back} onBack={() => setRoute({ page: "admin-courses" })}>
          {detailModal?.kind === "course" ? (
            <CourseAdminDetailView
              course={detailModal.data}
              groups={groups}
              teachers={teachers}
              token={token}
              t={t}
              locale={locale}
              onRefresh={() => refreshCourseDetail(detailModal.data.id)}
            />
          ) : (
            <p className="muted">{t.noData}</p>
          )}
        </AdminDetailPage>
      </div>
    );
  }

  return (
    <div className="content admin-content">
      <div className={userDetailOpen ? "admin-split has-detail" : "admin-split"}>
        <section className="admin-list-pane">
          {page === "admin-users" && (
            <AdminPanel title={t.users} icon={<Users />} actionLabel={t.createUser} onAction={() => setCreateModal("user")}>
              <DataTable
                selectedId={route.id}
                headers={[t.name, t.role, t.email, t.phone]}
                rows={users.map((user) => ({
                  id: user.id,
                  cells: [user.name, roleText(user.role, t), user.email ?? "-", user.phone_number ?? "-"],
                  onClick: () => setRoute({ page: "admin-users", id: user.id }),
                }))}
              />
            </AdminPanel>
          )}
          {page === "admin-groups" && (
            <AdminPanel title={t.groups} icon={<Shield />} actionLabel={t.createGroup} onAction={() => setCreateModal("group")}>
              <DataTable
                selectedId={route.id}
                headers={[t.name, t.students, t.status]}
                rows={groups.map((group) => ({
                  id: group.id,
                  cells: [group.name, String(group.student_count), statusText(group.status, locale)],
                  onClick: () => setRoute({ page: "admin-groups", id: group.id }),
                }))}
              />
            </AdminPanel>
          )}
          {page === "admin-courses" && (
            <AdminPanel title={t.courseCatalog} icon={<BookOpen />} actionLabel={t.createCourse} onAction={() => setCreateModal("course")}>
              <DataTable
                selectedId={route.id}
                headers={[t.title, t.level, t.lessons, t.teachers]}
                rows={courses.map((course) => ({
                  id: course.id,
                  cells: [course.title, course.level, String(course.lesson_count), course.teacher_names.join(", ") || "-"],
                  onClick: () => setRoute({ page: "admin-courses", id: course.id }),
                }))}
              />
              <p className="muted">{t.teachers}: {teachers.map((teacher) => teacher.name).join(", ") || t.noData}</p>
            </AdminPanel>
          )}
        </section>
        {userDetailOpen && (
          <AdminDetailPane title={detailModal.data.name} onClose={closeDetail}>
            {detailModal.kind === "user" && (
              <UserDetailView
                user={detailModal.data}
                groups={groups}
                token={token}
                t={t}
                locale={locale}
                onRefresh={() => refreshUserDetail(detailModal.data.id)}
              />
            )}
          </AdminDetailPane>
        )}
      </div>
      {createModal === "user" && (
        <Modal title={t.createUser} onClose={() => setCreateModal(null)}>
          <form className="modal-form" onSubmit={createUser}>
            <label>{t.name}<input required value={newUser.name} onChange={(event) => setNewUser({ ...newUser, name: event.target.value })} /></label>
            <label>{t.email}<input value={newUser.email} onChange={(event) => setNewUser({ ...newUser, email: event.target.value })} /></label>
            <label>{t.phone}<input value={newUser.phone_number} onChange={(event) => setNewUser({ ...newUser, phone_number: event.target.value })} /></label>
            <label>{t.role}<select value={newUser.role} onChange={(event) => setNewUser({ ...newUser, role: event.target.value as Role })}>
              <option value="student">{t.student}</option>
              <option value="teacher">{t.teacher}</option>
              <option value="admin">{t.admin}</option>
            </select></label>
            <button className="primary-button">{t.create}</button>
          </form>
        </Modal>
      )}
      {createModal === "group" && (
        <Modal title={t.createGroup} onClose={() => setCreateModal(null)}>
          <form className="modal-form" onSubmit={createGroup}>
            <label>{t.groupName}<input required value={newGroup.name} onChange={(event) => setNewGroup({ ...newGroup, name: event.target.value })} /></label>
            <label>{t.description}<input value={newGroup.description} onChange={(event) => setNewGroup({ ...newGroup, description: event.target.value })} /></label>
            <button className="primary-button">{t.create}</button>
          </form>
        </Modal>
      )}
      {createModal === "course" && (
        <Modal title={t.createCourse} onClose={() => setCreateModal(null)}>
          <form className="modal-form" onSubmit={createCourse}>
            <label>{t.courseTitle}<input required value={newCourse.title} onChange={(event) => setNewCourse({ ...newCourse, title: event.target.value })} /></label>
            <label>{t.description}<input value={newCourse.description} onChange={(event) => setNewCourse({ ...newCourse, description: event.target.value })} /></label>
            <label>{t.level}<input value={newCourse.level} onChange={(event) => setNewCourse({ ...newCourse, level: event.target.value })} /></label>
            <button className="primary-button">{t.create}</button>
          </form>
        </Modal>
      )}
    </div>
  );
}

function AdminPanel({ title, icon, actionLabel, onAction, children }: { title: string; icon: React.ReactNode; actionLabel?: string; onAction?: () => void; children: React.ReactNode }) {
  return (
    <section className="admin-panel">
      <div className="panel-title">
        <div className="panel-heading">
          {icon}
          <h2>{title}</h2>
        </div>
        {actionLabel && onAction && <button className="primary-button" onClick={onAction}><Plus size={16} /> {actionLabel}</button>}
      </div>
      {children}
    </section>
  );
}

function DataTable({ headers, rows, selectedId }: { headers: string[]; rows: { id: string; cells: string[]; onClick?: () => void }[]; selectedId?: string }) {
  return (
    <table className="data-table">
      <thead>
        <tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id} className={`${row.onClick ? "clickable-row" : ""} ${selectedId === row.id ? "selected-row" : ""}`} onClick={row.onClick}>
            {row.cells.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <section className="modal-card">
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="ghost-button icon-button" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

function AdminDetailPane({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="admin-detail-overlay">
      <button className="admin-detail-scrim" onClick={onClose} aria-label="Close details" />
      <aside className="admin-detail-pane">
        <div className="admin-detail-head">
          <h2>{title}</h2>
          <button className="ghost-button icon-button" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        {children}
      </aside>
    </div>
  );
}

function AdminDetailPage({ title, backLabel, onBack, children }: { title: string; backLabel: string; onBack: () => void; children: React.ReactNode }) {
  return (
    <section className="admin-detail-page">
      <div className="admin-detail-page-head">
        <button className="ghost-button" onClick={onBack}>
          <ArrowLeft size={17} /> {backLabel}
        </button>
        <h2>{title}</h2>
      </div>
      <div className="admin-detail-page-body">{children}</div>
    </section>
  );
}

function StatusBadge({ status, locale }: { status: Status; locale: "ru" | "en" }) {
  return <span className={`status-badge ${status}`}>{statusText(status, locale)}</span>;
}

function RoleBadge({ role, t }: { role: Role; t: (typeof copy)["en"] }) {
  return <span className="status-badge role-badge">{roleText(role, t)}</span>;
}

function DetailGrid({ items }: { items: { label: string; value: React.ReactNode }[] }) {
  return (
    <dl className="detail-list">
      {items.map((item) => (
        <div className="detail-line" key={item.label}>
          <dt>{item.label}</dt>
          <dd>{item.value || "-"}</dd>
        </div>
      ))}
    </dl>
  );
}

function AccountDetail({ user, t, locale }: { user: User; t: (typeof copy)["en"]; locale: "ru" | "en" }) {
  return (
    <div className="detail-stack">
      <DetailGrid items={[
        { label: t.name, value: user.name },
        { label: t.role, value: <RoleBadge role={user.role} t={t} /> },
        { label: t.email, value: user.email },
        { label: t.phone, value: user.phone_number },
        { label: t.language, value: locale.toUpperCase() },
        { label: t.status, value: <StatusBadge status={user.status} locale={locale} /> },
      ]} />
      <div className="notice">{t.changePasswordSoon}</div>
    </div>
  );
}

function UserDetailView({
  user,
  groups,
  token,
  t,
  locale,
  onRefresh,
}: {
  user: UserDetail;
  groups: Group[];
  token: string;
  t: (typeof copy)["en"];
  locale: "ru" | "en";
  onRefresh: () => Promise<void>;
}) {
  const [groupId, setGroupId] = useState("");
  const [error, setError] = useState("");
  const assignedIds = new Set(user.groups.map((group) => group.id));
  const availableGroups = groups.filter((group) => !assignedIds.has(group.id));
  const canAssignGroups = user.role === "student" || user.role === "teacher";

  async function addToGroup(event: FormEvent) {
    event.preventDefault();
    if (!groupId) return;
    setError("");
    try {
      if (user.role === "teacher") {
        await api(`/admin/groups/${groupId}/teachers`, token, {
          method: "POST",
          body: JSON.stringify({ teacher_id: user.id }),
        });
      } else {
        await api(`/admin/groups/${groupId}/members`, token, {
          method: "POST",
          body: JSON.stringify({ student_id: user.id }),
        });
      }
      setGroupId("");
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function removeFromGroup(id: string) {
    setError("");
    try {
      const path = user.role === "teacher" ? `/admin/groups/${id}/teachers/${user.id}` : `/admin/groups/${id}/members/${user.id}`;
      await api(path, token, { method: "DELETE" });
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="detail-stack">
      <h3>{t.basicInfo}</h3>
      <DetailGrid items={[
        { label: t.name, value: user.name },
        { label: t.role, value: <RoleBadge role={user.role} t={t} /> },
        { label: t.email, value: user.email },
        { label: t.phone, value: user.phone_number },
        { label: t.status, value: <StatusBadge status={user.status} locale={locale} /> },
      ]} />
      <h3>{t.assignedGroups}</h3>
      {canAssignGroups && (
        <AssignmentControl
          label={user.role === "teacher" ? t.assignGroup : t.addToGroup}
          placeholder={t.chooseGroup}
          value={groupId}
          onChange={setGroupId}
          onSubmit={addToGroup}
          options={availableGroups.map((group) => ({ id: group.id, label: group.name }))}
          t={t}
        />
      )}
      <AssignmentList
        items={user.groups.map((group) => ({
          id: group.id,
          label: `${group.name} · ${statusText(group.status, locale)}`,
          onRemove: canAssignGroups ? () => removeFromGroup(group.id) : undefined,
        }))}
        empty={t.noGroupsAssigned}
        removeLabel={t.remove}
      />
      {error && <div className="error">{error}</div>}
    </div>
  );
}

function GroupDetailView({
  group,
  students,
  teachers,
  courses,
  token,
  t,
  locale,
  onRefresh,
}: {
  group: GroupDetail;
  students: User[];
  teachers: User[];
  courses: Course[];
  token: string;
  t: (typeof copy)["en"];
  locale: "ru" | "en";
  onRefresh: () => Promise<void>;
}) {
  const [studentId, setStudentId] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [error, setError] = useState("");
  const memberIds = new Set(group.members.map((member) => member.id));
  const teacherIds = new Set((group.teachers ?? []).map((teacher) => teacher.id));
  const courseIds = new Set(group.courses.map((course) => course.id));
  const availableStudents = students.filter((student) => !memberIds.has(student.id));
  const availableTeachers = teachers.filter((teacher) => !teacherIds.has(teacher.id));
  const availableCourses = courses.filter((course) => !courseIds.has(course.id));

  async function addStudent(event: FormEvent) {
    event.preventDefault();
    if (!studentId) return;
    setError("");
    try {
      await api(`/admin/groups/${group.id}/members`, token, {
        method: "POST",
        body: JSON.stringify({ student_id: studentId }),
      });
      setStudentId("");
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function assignCourse(event: FormEvent) {
    event.preventDefault();
    if (!courseId) return;
    setError("");
    try {
      await api(`/admin/courses/${courseId}/groups`, token, {
        method: "POST",
        body: JSON.stringify({ group_id: group.id }),
      });
      setCourseId("");
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function assignTeacher(event: FormEvent) {
    event.preventDefault();
    if (!teacherId) return;
    setError("");
    try {
      await api(`/admin/groups/${group.id}/teachers`, token, {
        method: "POST",
        body: JSON.stringify({ teacher_id: teacherId }),
      });
      setTeacherId("");
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function removeStudent(id: string) {
    setError("");
    try {
      await api(`/admin/groups/${group.id}/members/${id}`, token, { method: "DELETE" });
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function unassignCourse(id: string) {
    setError("");
    try {
      await api(`/admin/courses/${id}/groups/${group.id}`, token, { method: "DELETE" });
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function removeTeacher(id: string) {
    setError("");
    try {
      await api(`/admin/groups/${group.id}/teachers/${id}`, token, { method: "DELETE" });
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="detail-stack">
      <DetailGrid items={[
        { label: t.name, value: group.name },
        { label: t.description, value: group.description },
        { label: t.status, value: <StatusBadge status={group.status} locale={locale} /> },
        { label: t.students, value: String(group.student_count) },
      ]} />
      <h3>{t.groupMembers}</h3>
      <AssignmentControl
        label={t.addStudent}
        placeholder={t.chooseStudent}
        value={studentId}
        onChange={setStudentId}
        onSubmit={addStudent}
        options={availableStudents.map((student) => ({ id: student.id, label: `${student.name} · ${student.email ?? student.phone_number ?? "-"}` }))}
        t={t}
      />
      <AssignmentList
        items={group.members.map((member) => ({
          id: member.id,
          label: `${member.name} · ${member.email ?? member.phone_number ?? "-"}`,
          onRemove: () => removeStudent(member.id),
        }))}
        empty={t.noStudentsInGroup}
        removeLabel={t.remove}
      />
      <h3>{t.assignedTeachers}</h3>
      <AssignmentControl
        label={t.assignTeacher}
        placeholder={t.chooseTeacher}
        value={teacherId}
        onChange={setTeacherId}
        onSubmit={assignTeacher}
        options={availableTeachers.map((teacher) => ({ id: teacher.id, label: `${teacher.name} · ${teacher.email ?? teacher.phone_number ?? "-"}` }))}
        t={t}
      />
      <AssignmentList
        items={(group.teachers ?? []).map((teacher) => ({
          id: teacher.id,
          label: `${teacher.name} · ${teacher.email ?? teacher.phone_number ?? "-"}`,
          onRemove: () => removeTeacher(teacher.id),
        }))}
        empty={t.noTeachersAssigned}
        removeLabel={t.remove}
      />
      <h3>{t.assignedCourses}</h3>
      <AssignmentControl
        label={t.assignCourse}
        placeholder={t.chooseCourse}
        value={courseId}
        onChange={setCourseId}
        onSubmit={assignCourse}
        options={availableCourses.map((course) => ({ id: course.id, label: course.title }))}
        t={t}
      />
      <AssignmentList
        items={group.courses.map((course) => ({
          id: course.id,
          label: `${course.title} · ${statusText(course.status, locale)}`,
          onRemove: () => unassignCourse(course.id),
        }))}
        empty={t.noCoursesAssigned}
        removeLabel={t.remove}
      />
      {error && <div className="error">{error}</div>}
    </div>
  );
}

function CourseAdminDetailView({
  course,
  groups,
  teachers,
  token,
  t,
  locale,
  onRefresh,
}: {
  course: Course;
  groups: Group[];
  teachers: User[];
  token: string;
  t: (typeof copy)["en"];
  locale: "ru" | "en";
  onRefresh: () => Promise<void>;
}) {
  const [groupId, setGroupId] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const [error, setError] = useState("");
  const assignedGroupIds = new Set((course.groups ?? []).map((group) => group.id));
  const assignedTeacherIds = new Set((course.instructors ?? []).map((teacher) => teacher.id));
  const availableGroups = groups.filter((group) => !assignedGroupIds.has(group.id));
  const availableTeachers = teachers.filter((teacher) => !assignedTeacherIds.has(teacher.id));

  async function assignGroup(event: FormEvent) {
    event.preventDefault();
    if (!groupId) return;
    setError("");
    try {
      await api(`/admin/courses/${course.id}/groups`, token, {
        method: "POST",
        body: JSON.stringify({ group_id: groupId }),
      });
      setGroupId("");
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function assignTeacher(event: FormEvent) {
    event.preventDefault();
    if (!teacherId) return;
    setError("");
    try {
      await api(`/admin/courses/${course.id}/teachers`, token, {
        method: "POST",
        body: JSON.stringify({ teacher_id: teacherId }),
      });
      setTeacherId("");
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function unassignGroup(id: string) {
    setError("");
    try {
      await api(`/admin/courses/${course.id}/groups/${id}`, token, { method: "DELETE" });
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function unassignTeacher(id: string) {
    setError("");
    try {
      await api(`/admin/courses/${course.id}/teachers/${id}`, token, { method: "DELETE" });
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="detail-stack">
      <DetailGrid items={[
        { label: t.title, value: course.title },
        { label: t.description, value: course.description },
        { label: t.level, value: course.level },
        { label: t.status, value: <StatusBadge status={course.status} locale={locale} /> },
        { label: t.lessons, value: String(course.lesson_count) },
      ]} />
      <h3>{t.assignedTeachers}</h3>
      <AssignmentControl
        label={t.assignTeacher}
        placeholder={t.chooseTeacher}
        value={teacherId}
        onChange={setTeacherId}
        onSubmit={assignTeacher}
        options={availableTeachers.map((teacher) => ({ id: teacher.id, label: teacher.name }))}
        t={t}
      />
      <AssignmentList
        items={(course.instructors ?? []).map((teacher) => ({
          id: teacher.id,
          label: `${teacher.name} · ${teacher.email ?? teacher.phone_number ?? "-"}`,
          onRemove: () => unassignTeacher(teacher.id),
        }))}
        empty={t.noTeachersAssigned}
        removeLabel={t.remove}
      />
      <h3>{t.groups}</h3>
      <AssignmentControl
        label={t.assignGroup}
        placeholder={t.chooseGroup}
        value={groupId}
        onChange={setGroupId}
        onSubmit={assignGroup}
        options={availableGroups.map((group) => ({ id: group.id, label: group.name }))}
        t={t}
      />
      <AssignmentList
        items={(course.groups ?? []).map((group) => ({
          id: group.id,
          label: `${group.name} · ${statusText(group.status, locale)}`,
          onRemove: () => unassignGroup(group.id),
        }))}
        empty={t.noGroupsAssigned}
        removeLabel={t.remove}
      />
      <h3>{t.modules}</h3>
      <SimpleList items={(course.modules ?? []).map((module) => `${module.position}. ${module.title} · ${module.lectures.length} ${t.lessons.toLowerCase()}`)} empty={t.noData} />
      {error && <div className="error">{error}</div>}
    </div>
  );
}

function AssignmentControl({
  label,
  placeholder,
  value,
  options,
  t,
  onChange,
  onSubmit,
}: {
  label: string;
  placeholder: string;
  value: string;
  options: { id: string; label: string }[];
  t: (typeof copy)["en"];
  onChange: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
}) {
  return (
    <form className="assignment-control" onSubmit={onSubmit}>
      <select value={value} onChange={(event) => onChange(event.target.value)} disabled={!options.length}>
        <option value="">{options.length ? placeholder : t.noAvailableOptions}</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
      <button className="secondary-button" disabled={!value}>
        <Plus size={15} /> {label}
      </button>
    </form>
  );
}

function AssignmentList({
  items,
  empty,
  removeLabel,
}: {
  items: { id: string; label: string; onRemove?: () => void }[];
  empty: string;
  removeLabel: string;
}) {
  if (!items.length) return <p className="muted">{empty}</p>;
  return (
    <div className="assignment-list">
      {items.map((item) => (
        <div className="assignment-row" key={item.id}>
          <span>{item.label}</span>
          {item.onRemove && (
            <button className="ghost-button compact-button" onClick={item.onRemove}>
              {removeLabel}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

function SimpleList({ items, empty }: { items: string[]; empty: string }) {
  if (!items.length) return <p className="muted">{empty}</p>;
  return <div className="simple-list">{items.map((item) => <span key={item}>{item}</span>)}</div>;
}

export default App;
