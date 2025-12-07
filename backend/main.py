from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy import create_engine, Column, Integer, String, Float, Boolean, ForeignKey, DateTime
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship, Session
from pydantic import BaseModel
from datetime import datetime, timedelta
from typing import List, Optional
import bcrypt
import os
from jose import JWTError, jwt
from dotenv import load_dotenv

# Cargar variables de entorno
load_dotenv()

# Configuración JWT
SECRET_KEY = os.getenv("SECRET_KEY", "smart_young_people_secret_key_2024_for_thesis_project")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

# Configuración OAuth2
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")

# Configuración de la base de datos SQLite
SQLALCHEMY_DATABASE_URL = "sqlite:///./syp_platform.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Modelos de la base de datos xd 
class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    email = Column(String, unique=True, index=True)
    full_name = Column(String)
    hashed_password = Column(String)
    career = Column(String)
    semester = Column(String, default="1ro")
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class Course(Base):
    __tablename__ = "courses"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    description = Column(String)
    category = Column(String)
    instructor = Column(String)
    schedule = Column(String)
    duration = Column(String)
    price = Column(Float)
    image_url = Column(String)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class Enrollment(Base):
    __tablename__ = "enrollments"
    
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("users.id"))
    course_id = Column(Integer, ForeignKey("courses.id"))
    progress = Column(Float, default=0.0)
    enrolled_at = Column(DateTime, default=datetime.utcnow)
    
    student = relationship("User")
    course = relationship("Course")

class Grade(Base):
    __tablename__ = "grades"
    
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("users.id"))
    course_id = Column(Integer, ForeignKey("courses.id"))
    grade = Column(Float)
    status = Column(String, default="En curso")
    date = Column(DateTime, default=datetime.utcnow)
    
    student = relationship("User")
    course = relationship("Course")

# Creacuon de tablas 
Base.metadata.create_all(bind=engine)

# Modelos Pydantic
class UserBase(BaseModel):
    username: str
    email: str
    full_name: str
    career: str

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: int
    semester: str
    is_active: bool
    
    class Config:
        from_attributes = True

class LoginRequest(BaseModel):
    username: str
    password: str

class LoginResponse(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

class CourseBase(BaseModel):
    name: str
    description: str
    category: str
    instructor: str
    schedule: str
    duration: str
    price: float
    image_url: str

class CourseResponse(CourseBase):
    id: int
    is_active: bool
    
    class Config:
        from_attributes = True

class EnrollmentRequest(BaseModel):
    course_id: int

class GradeResponse(BaseModel):
    id: int
    course_name: str
    grade: float
    status: str
    date: Optional[datetime]
    
    class Config:
        from_attributes = True

class StudentCourseResponse(BaseModel):
    course_id: int
    course_name: str
    instructor: str
    schedule: str
    progress: float
    
    class Config:
        from_attributes = True

app = FastAPI(title="SMART YOUNG PEOPLE API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000", 
        "http://localhost:5500",
        "http://127.0.0.1:5500",
        "http://localhost:8000",
        "http://127.0.0.1:8000"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))

def create_access_token(data: dict, expires_delta: timedelta = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    
    user = db.query(User).filter(User.username == username).first()
    if user is None:
        raise credentials_exception
    return user

def initialize_data(db: Session):
    if db.query(Course).count() == 0:
        print("📦 Creando 6 cursos espectaculares...")
        
        # Creacion de ccursoas
        sample_courses = [
    Course(
        name="📈 Marketing Digital Estratégico",
        description="Domina SEO, redes sociales, publicidad online y análisis de datos. Conviértete en experto en estrategias digitales para empresas modernas.",
        category="Marketing",
        instructor="Ana López",
        schedule="Lunes a Sabado 8:00-12:00 y 13:00-17:00",
        duration="1 Año",
        price=48.00,
        image_url="imagenes/marketing.jpeg"
    ),
    Course(
        name="💼 Administración de Empresas",
        description="Aprende gestión empresarial, liderazgo, finanzas y recursos humanos. Formación integral para futuros directivos y emprendedores.",
        category="Administración",
        instructor="Carlos Mendoza",
        schedule="Lunes a Sabado 8:00-12:00 y 13:00-17:00",
        duration="1 Año",
        price=48.00,
        image_url="imagenes/administracion.jpeg"
    ),
    Course(
        name="📊 Contabilidad Financiera",
        description="Domina estados financieros, impuestos, auditoría y software contable. Esencial para profesionales en el mundo empresarial.",
        category="Contabilidad",
        instructor="María Rodríguez",
        schedule="Lunes a Sabado 8:00-12:00 y 13:00-17:00",
        duration="1 Año",
        price=48.00,
        image_url="imagenes/contabilidad.jpeg"
    ),
    Course(
        name="🤝 Atención al Cliente Excellence",
        description="Desarrolla habilidades de comunicación, resolución de conflictos y fidelización de clientes. Clave para el éxito en servicio al cliente.",
        category="Servicio al Cliente",
        instructor="Roberto Silva",
        schedule="Lunes a Sabado 8:00-12:00 y 13:00-17:00",
        duration="6 Meses",
        price=48.00,
        image_url="imagenes/atencion.jpeg"
    ),
    Course(
        name="🍽️ Gastronomía Profesional",
        description="Técnicas culinarias, gestión de restaurantes, pastelería y cocina internacional. Para aspirantes a chefs y emprendedores gastronómicos.",
        category="Gastronomía",
        instructor="Sofía Ramírez",
        schedule="Lunes a Sabado 8:00-12:00 y 13:00-17:00",
        duration="2 Años",
        price=60.00,
        image_url="imagenes/gastronomia.jpeg"
    ),
    Course(
        name="💻 Computación y Ofimática Avanzada",
        description="Paquete Office, herramientas digitales, productividad y tecnologías de información. Esencial para cualquier profesional moderno.",
        category="Computación",
        instructor="Juan Pérez",
        schedule="Lunes a Sabado 8:00-12:00 y 13:00-17:00",
        duration="6 Meses",
        price=48.00,
        image_url="imagenes/computacion.jpeg"
    )
]
        
        for course in sample_courses:
            db.add(course)
        
        # Crear usuario admin (Esto solo es un ejemplo xd)
        admin_user = User(
            username="admin",
            email="admin@syp.com",
            full_name="Administrador SYP",
            hashed_password=hash_password("admin123"),
            career="Administración",
            semester="1ro"
        )
        db.add(admin_user)
        
        db.commit()
        print("✅ 6 cursos espectaculares creados exitosamente!")

@app.on_event("startup")
def startup_event():
    db = SessionLocal()
    initialize_data(db)
    db.close()

@app.post("/register/", response_model=UserResponse)
def register(user: UserCreate, db: Session = Depends(get_db)):
    # Verificar si el usuario ya existe
    if db.query(User).filter(User.username == user.username).first():
        raise HTTPException(status_code=400, detail="Username already registered")
    if db.query(User).filter(User.email == user.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Crear usuario
    hashed_password = hash_password(user.password)
    db_user = User(
        username=user.username,
        email=user.email,
        full_name=user.full_name,
        hashed_password=hashed_password,
        career=user.career
    )
    
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    
    return db_user

# LOGIN 
@app.post("/login/", response_model=LoginResponse)
def login(login_data: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == login_data.username).first()
    
    if not user or not verify_password(login_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Credenciales incorrectas",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Crear token real
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.username}, 
        expires_delta=access_token_expires
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }

@app.get("/courses/", response_model=List[CourseResponse])
def get_courses(db: Session = Depends(get_db)):
    courses = db.query(Course).filter(Course.is_active == True).all()
    return courses

@app.get("/students/{student_id}/grades", response_model=List[GradeResponse])
def get_student_grades(student_id: int, db: Session = Depends(get_db)):
    grades = db.query(Grade).filter(Grade.student_id == student_id).all()
    
    grade_responses = []
    for grade in grades:
        grade_responses.append(GradeResponse(
            id=grade.id,
            course_name=grade.course.name,
            grade=grade.grade,
            status=grade.status,
            date=grade.date
        ))
    
    return grade_responses

@app.get("/students/{student_id}/courses", response_model=List[StudentCourseResponse])
def get_student_courses(student_id: int, db: Session = Depends(get_db)):
    enrollments = db.query(Enrollment).filter(Enrollment.student_id == student_id).all()
    
    course_responses = []
    for enrollment in enrollments:
        course_responses.append(StudentCourseResponse(
            course_id=enrollment.course.id,
            course_name=enrollment.course.name,
            instructor=enrollment.course.instructor,
            schedule=enrollment.course.schedule,
            progress=enrollment.progress
        ))
    
    return course_responses

@app.post("/students/{student_id}/enroll/")
def enroll_course(student_id: int, enrollment: EnrollmentRequest, db: Session = Depends(get_db)):
    # Verificar si el estudiante existe
    student = db.query(User).filter(User.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Verificar si el curso existe
    course = db.query(Course).filter(Course.id == enrollment.course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    # Verificar si ya está inscrito
    existing_enrollment = db.query(Enrollment).filter(
        Enrollment.student_id == student_id,
        Enrollment.course_id == enrollment.course_id
    ).first()
    
    if existing_enrollment:
        raise HTTPException(status_code=400, detail="Already enrolled in this course")
    
    # Crear inscripción
    new_enrollment = Enrollment(
        student_id=student_id,
        course_id=enrollment.course_id,
        progress=0.0
    )
    
    # Crear registro de calificación
    new_grade = Grade(
        student_id=student_id,
        course_id=enrollment.course_id,
        grade=0.0,
        status="En curso"
    )
    
    db.add(new_enrollment)
    db.add(new_grade)
    db.commit()
    
    return {"message": "Successfully enrolled in course"}

# Endpoint para agregar datos de ejemplo
@app.post("/add-sample-data/")
def add_sample_data(db: Session = Depends(get_db)):
    # Agregar algunas inscripciones y calificaciones de ejemplo
    student = db.query(User).filter(User.username == "admin").first()
    
    if student:
        courses = db.query(Course).all()
        
        for i, course in enumerate(courses[:2]):
            # Inscribir en curso
            enrollment = Enrollment(
                student_id=student.id,
                course_id=course.id,
                progress=100.0 if i == 0 else 75.0
            )
            db.add(enrollment)
            
            # Agregar calificación (Esto se puede modficar de ora manera despues)
            grade = Grade(
                student_id=student.id,
                course_id=course.id,
                grade=95.0 if i == 0 else 88.0,
                status="Aprobado"
            )
            db.add(grade)
        
        db.commit()
    
    return {"message": "Sample data added successfully"}

@app.get("/me/", response_model=UserResponse)
async def read_users_me(current_user: User = Depends(get_current_user)):
    return current_user

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)