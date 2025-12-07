const API_BASE_URL = 'http://127.0.0.1:8000';

// Estado de la aplicación
let currentUser = null;
let accessToken = null;

// Elementos del DOM
const menuToggle = document.getElementById('menu-toggle');
const sidebar = document.getElementById('sidebar');
const closeBtn = document.getElementById('close-btn');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const coursesContainer = document.getElementById('courses-container');
const gradesTableBody = document.getElementById('grades-table-body');
const coursesTableBody = document.getElementById('courses-table-body');
const welcomeMessage = document.getElementById('welcome-message');

// ==================== FUNCIONES DE GESTIÓN DE SESIÓN ====================

// Función para hacer fetch con autenticación
async function authFetch(url, options = {}) {
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };
    
    if (accessToken) {
        headers['Authorization'] = `Bearer ${accessToken}`;
    }
    
    const response = await fetch(url, {
        ...options,
        headers
    });
    
    if (response.status === 401) {
        // Token expirado o inválido
        logout();
        showPage('login-page');
        throw new Error('Sesión expirada. Por favor, inicia sesión nuevamente.');
    }
    
    return response;
}

// Guardar sesión en localStorage
function saveSession(user, token) {
    localStorage.setItem('syp_user', JSON.stringify(user));
    localStorage.setItem('syp_token', token);
    currentUser = user;
    accessToken = token;
}

// Cargar sesión desde localStorage
function loadSession() {
    const savedUser = localStorage.getItem('syp_user');
    const savedToken = localStorage.getItem('syp_token');
    
    if (savedUser && savedToken) {
        currentUser = JSON.parse(savedUser);
        accessToken = savedToken;
        return true;
    }
    return false;
}

// Limpiar sesión
function clearSession() {
    localStorage.removeItem('syp_user');
    localStorage.removeItem('syp_token');
    currentUser = null;
    accessToken = null;
}

// Verificar si hay sesión activa
function checkSession() {
    if (loadSession() && currentUser && welcomeMessage) {
        welcomeMessage.textContent = `Bienvenido de nuevo, ${currentUser.full_name}`;
        return true;
    }
    return false;
}

// ==================== FUNCIONES DE UI ====================

// Mostrar/ocultar menú hamburguesa
if (menuToggle) {
    menuToggle.addEventListener('click', () => {
        sidebar.classList.add('active');
    });
}

if (closeBtn) {
    closeBtn.addEventListener('click', () => {
        sidebar.classList.remove('active');
    });
}

// Mostrar formulario de registro
function showRegisterForm() {
    document.getElementById('login-form').closest('.login-container').style.display = 'none';
    document.getElementById('register-container').style.display = 'block';
}

// Mostrar formulario de login
function showLoginForm() {
    document.getElementById('register-container').style.display = 'none';
    document.getElementById('login-form').closest('.login-container').style.display = 'block';
}

// Mostrar mensajes
function showMessage(elementId, message, type) {
    const element = document.getElementById(elementId);
    if (element) {
        element.innerHTML = `<div class="message ${type}">${message}</div>`;
        setTimeout(() => element.innerHTML = '', 5000);
    }
}

// Mostrar página específica
function showPage(pageId) {
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    
    const targetPage = document.getElementById(pageId);
    if (targetPage) {
        targetPage.classList.add('active');
    }
    
    if (sidebar) {
        sidebar.classList.remove('active');
    }
    
    // Cargar datos según la página
    if (pageId === 'courses-page') {
        loadCourses();
    } else if (pageId === 'student-panel' && currentUser) {
        loadDashboardData();
    }
}

// Mostrar sección específica en el panel del estudiante
function showStudentSection(section) {
    document.querySelectorAll('.student-section').forEach(section => {
        section.classList.remove('active');
    });
    
    document.getElementById(`${section}-section`).classList.add('active');
    
    document.querySelectorAll('.student-sidebar a').forEach(link => {
        link.classList.remove('active');
    });
    
    if (event && event.target) {
        event.target.classList.add('active');
    }
}

// ==================== FUNCIONES DE DATOS ====================

// Cargar cursos desde el backend
async function loadCourses() {
    if (!coursesContainer) return;
    
    try {
        console.log('🔄 Cargando cursos desde:', `${API_BASE_URL}/courses/`);
        
        const response = await fetch(`${API_BASE_URL}/courses/`);
        
        if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status}`);
        }
        
        const courses = await response.json();
        console.log('✅ Cursos cargados:', courses.length);
        
        coursesContainer.innerHTML = '';
        courses.forEach(course => {
            const courseCard = document.createElement('div');
            courseCard.className = 'course-card';
            
            // Determinar nivel basado en el precio
            const level = course.price > 500 ? 'advanced' : course.price > 400 ? 'intermediate' : 'beginner';
            const levelText = course.price > 500 ? 'Avanzado' : course.price > 400 ? 'Intermedio' : 'Principiante';
            
            courseCard.innerHTML = `
                <div class="course-img" style="background-image: url('${course.image_url}')">
                    ${course.price > 500 ? '<div class="course-badge">🔥 POPULAR</div>' : ''}
                    <span class="course-category">${course.category}</span>
                    <span class="course-duration">${course.duration}</span>
                </div>
                <div class="course-content">
                    <h3>${course.name}</h3>
                    <p class="course-description">${course.description}</p>
                    
                    <div class="course-features">
                        <span class="course-feature">
                            <i class="fas fa-chart-line"></i>
                            <span class="course-level ${level}">${levelText}</span>
                        </span>
                        <span class="course-feature">
                            <i class="fas fa-star"></i>
                            <span>4.8</span>
                        </span>
                        <span class="course-feature">
                            <i class="fas fa-users"></i>
                            <span>${Math.floor(Math.random() * 100) + 50} estudiantes</span>
                        </span>
                    </div>
                    
                    <div class="course-meta">
                        <span class="course-instructor"><i class="fas fa-user-graduate"></i> ${course.instructor}</span>
                        <span class="course-schedule"><i class="fas fa-clock"></i> ${course.schedule}</span>
                    </div>
                    
                    <div class="course-price">$${course.price.toFixed(2)}</div>
                    
                    <!-- NUEVOS BOTONES CON DISEÑO MEJORADO -->
                    <div class="course-actions">
                        <button class="btn-course btn-enroll ${course.price > 500 ? 'pulse' : ''}" onclick="enrollInCourse(${course.id})">
                            <i class="fas fa-plus-circle"></i> Inscribirse
                        </button>
                        <button class="btn-course btn-details" onclick="viewCourseDetails(${course.id})">
                            <i class="fas fa-info-circle"></i> Detalles
                        </button>
                    </div>
                </div>
            `;
            coursesContainer.appendChild(courseCard);
        });
        
        // Si no hay cursos
        if (courses.length === 0) {
            coursesContainer.innerHTML = `
                <div style="text-align: center; padding: 3rem; color: var(--neutral-600);">
                    <i class="fas fa-book" style="font-size: 3rem; margin-bottom: 1rem;"></i>
                    <h3>No hay cursos disponibles</h3>
                    <p>Pronto agregaremos nuevos cursos.</p>
                </div>
            `;
        }
        
    } catch (error) {
        console.error('❌ Error loading courses:', error);
        coursesContainer.innerHTML = `
            <div style="text-align: center; padding: 40px; color: #666;">
                <i class="fas fa-exclamation-triangle" style="font-size: 3rem; margin-bottom: 20px; color: #ff6b6b;"></i>
                <h3>Error al cargar los cursos</h3>
                <p>No se pudieron cargar los cursos. Verifica que el backend esté ejecutándose.</p>
                <p><small>Error: ${error.message}</small></p>
                <button onclick="loadCourses()" class="btn btn-primary" style="margin-top: 15px;">
                    <i class="fas fa-redo"></i> Reintentar
                </button>
            </div>
        `;
    }
}

// Cargar todos los datos del dashboard
async function loadDashboardData() {
    if (!currentUser) return;
    
    try {
        await Promise.all([
            loadGrades(),
            loadStudentCourses(),
            loadStudentProfile()
        ]);
        console.log('✅ Dashboard cargado completamente');
    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
}

// Cargar calificaciones del estudiante
async function loadGrades() {
    if (!currentUser || !gradesTableBody) return;
    
    try {
        const response = await authFetch(`${API_BASE_URL}/students/${currentUser.id}/grades`);
        
        if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status}`);
        }
        
        const grades = await response.json();
        
        gradesTableBody.innerHTML = '';
        
        if (grades.length === 0) {
            gradesTableBody.innerHTML = `
                <tr>
                    <td colspan="4" style="text-align: center; color: #666; padding: 2rem;">
                        <i class="fas fa-graduation-cap" style="font-size: 2rem; margin-bottom: 1rem;"></i>
                        <p>No tienes calificaciones aún</p>
                    </td>
                </tr>
            `;
            return;
        }
        
        grades.forEach(grade => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${grade.course_name}</td>
                <td>${grade.grade > 0 ? grade.grade.toFixed(1) : '-'}</td>
                <td><span class="status-${grade.status.toLowerCase()}">${grade.status}</span></td>
                <td>${grade.date ? new Date(grade.date).toLocaleDateString() : '-'}</td>
            `;
            gradesTableBody.appendChild(row);
        });
    } catch (error) {
        console.error('Error loading grades:', error);
        gradesTableBody.innerHTML = `
            <tr>
                <td colspan="4" style="text-align: center; color: #666; padding: 1rem;">
                    <i class="fas fa-exclamation-circle"></i> Error al cargar calificaciones
                </td>
            </tr>
        `;
    }
}

// Cargar cursos del estudiante
async function loadStudentCourses() {
    if (!currentUser || !coursesTableBody) return;
    
    try {
        const response = await authFetch(`${API_BASE_URL}/students/${currentUser.id}/courses`);
        
        if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status}`);
        }
        
        const studentCourses = await response.json();
        
        coursesTableBody.innerHTML = '';
        
        if (studentCourses.length === 0) {
            coursesTableBody.innerHTML = `
                <tr>
                    <td colspan="5" style="text-align: center; color: #666; padding: 2rem;">
                        <i class="fas fa-book" style="font-size: 2rem; margin-bottom: 1rem;"></i>
                        <p>No estás inscrito en ningún curso</p>
                        <button onclick="showPage('courses-page')" class="btn btn-primary" style="margin-top: 1rem;">
                            <i class="fas fa-search"></i> Explorar cursos
                        </button>
                    </td>
                </tr>
            `;
            return;
        }
        
        studentCourses.forEach(course => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${course.course_name}</td>
                <td>${course.instructor}</td>
                <td>${course.schedule}</td>
                <td>
                    <div style="display: flex; align-items: center; gap: 0.5rem;">
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${course.progress}%"></div>
                        </div>
                        ${course.progress}%
                    </div>
                </td>
                <td>
                    <button class="btn-outline" onclick="viewCourseDetails(${course.course_id})" style="padding: 0.5rem 1rem; font-size: 0.875rem;">
                        <i class="fas fa-eye"></i> Ver
                    </button>
                </td>
            `;
            coursesTableBody.appendChild(row);
        });
    } catch (error) {
        console.error('Error loading student courses:', error);
        coursesTableBody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; color: #666; padding: 1rem;">
                    <i class="fas fa-exclamation-circle"></i> Error al cargar cursos
                </td>
            </tr>
        `;
    }
}

// Cargar perfil del estudiante
async function loadStudentProfile() {
    if (!currentUser) return;
    
    try {
        document.getElementById('student-name').textContent = currentUser.full_name;
        document.getElementById('student-email').textContent = currentUser.email;
        document.getElementById('student-career').textContent = currentUser.career;
        document.getElementById('student-username').textContent = currentUser.username;
        document.getElementById('student-semester').textContent = currentUser.semester || 'No especificado';
    } catch (error) {
        console.error('Error loading profile:', error);
    }
}

// ==================== MANEJADORES DE FORMULARIOS ====================

// Manejar inicio de sesión
if (loginForm) {
    loginForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        
        if (!username || !password) {
            showMessage('login-message', 'Por favor, completa todos los campos', 'error');
            return;
        }
        
        try {
            const response = await fetch(`${API_BASE_URL}/login/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ username, password })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                // Guardar sesión con JWT
                saveSession(data.user, data.access_token);
                
                welcomeMessage.textContent = `Bienvenido, ${currentUser.full_name}`;
                showPage('student-panel');
                await loadDashboardData();
                showMessage('login-message', '¡Inicio de sesión exitoso!', 'success');
                
                // Limpiar formulario
                loginForm.reset();
            } else {
                showMessage('login-message', data.detail || 'Error en el inicio de sesión', 'error');
            }
        } catch (error) {
            console.error('Login error:', error);
            showMessage('login-message', 'Error de conexión con el servidor', 'error');
        }
    });
}

// Manejar registro
if (registerForm) {
    registerForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const userData = {
            full_name: document.getElementById('reg-name').value,
            email: document.getElementById('reg-email').value,
            username: document.getElementById('reg-username').value,
            password: document.getElementById('reg-password').value,
            career: document.getElementById('reg-career').value
        };
        
        // Validación básica
        if (!userData.full_name || !userData.email || !userData.username || !userData.password || !userData.career) {
            showMessage('register-message', 'Por favor, completa todos los campos', 'error');
            return;
        }
        
        try {
            const response = await fetch(`${API_BASE_URL}/register/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(userData)
            });
            
            const data = await response.json();
            
            if (response.ok) {
                showMessage('register-message', '¡Registro exitoso! Ahora puedes iniciar sesión.', 'success');
                registerForm.reset();
                setTimeout(() => showLoginForm(), 2000);
            } else {
                showMessage('register-message', data.detail || 'Error en el registro', 'error');
            }
        } catch (error) {
            console.error('Register error:', error);
            showMessage('register-message', 'Error de conexión con el servidor', 'error');
        }
    });
}

// ==================== FUNCIONES DE NEGOCIO ====================

// Cerrar sesión
function logout() {
    clearSession();
    showPage('home-page');
    
    // Limpiar formularios si existen
    if (loginForm) loginForm.reset();
    if (registerForm) registerForm.reset();
    
    // Limpiar mensajes
    const loginMessage = document.getElementById('login-message');
    if (loginMessage) loginMessage.innerHTML = '';
    
    const registerMessage = document.getElementById('register-message');
    if (registerMessage) registerMessage.innerHTML = '';
    
    console.log('👋 Sesión cerrada');
}

// Inscribirse en un curso
async function enrollInCourse(courseId) {
    if (!currentUser) {
        showMessage('login-message', 'Debes iniciar sesión para inscribirte en un curso', 'error');
        showPage('login-page');
        return;
    }
    
    // Obtener el nombre del curso para el mensaje
    const courseCard = event?.target?.closest('.course-card');
    let courseName = 'este curso';
    
    if (courseCard) {
        courseName = courseCard.querySelector('h3')?.textContent || 'este curso';
    }
    
    const userConfirmed = confirm(
        `🎓 CONFIRMAR INSCRIPCIÓN\n\n` +
        `¿Estás seguro de que quieres inscribirte en:\n\n` +
        `"${courseName}"?\n\n` +
        `✅ Acceso inmediato al contenido\n` +
        `📚 Material disponible 24/7\n` +
        `👨‍🏫 Soporte de instructor incluido\n` +
        `📝 Proyectos prácticos y evaluaciones\n\n` +
        `Precio: $${courseCard?.querySelector('.course-price')?.textContent?.replace('$', '') || '--'}`
    );
    
    if (!userConfirmed) {
        console.log('Inscripción cancelada por el usuario');
        return;
    }
    
    try {
        console.log(`🔄 Inscribiendo en curso ID: ${courseId}`);
        
        const response = await authFetch(`${API_BASE_URL}/students/${currentUser.id}/enroll/`, {
            method: 'POST',
            body: JSON.stringify({ course_id: courseId })
        });
        
        if (response.ok) {
            showMessage('login-message', 
                `🎉 ¡INSCRIPCIÓN EXITOSA!\n\n` +
                `Ahora tienes acceso completo a:\n` +
                `"${courseName}"\n\n` +
                `📖 Revisa "Mis Cursos" en tu panel estudiantil\n` +
                `⏰ El material estará disponible inmediatamente\n` +
                `👤 Instructor: ${courseCard?.querySelector('.course-instructor')?.textContent || 'Por asignar'}`, 
                'success');
            
            console.log(`✅ Inscripción exitosa en curso ID: ${courseId}`);
            
            if (document.getElementById('student-panel')?.classList.contains('active')) {
                console.log('🔄 Actualizando lista de cursos en panel...');
                await loadStudentCourses();
            }
            
            if (courseCard) {
                courseCard.style.transform = 'scale(1.02)';
                courseCard.style.boxShadow = '0 0 20px rgba(0, 200, 83, 0.3)';
                setTimeout(() => {
                    courseCard.style.transform = '';
                    courseCard.style.boxShadow = '';
                }, 1000);
            }
            
        } else {
            const data = await response.json();
            const errorMsg = data.detail || 'Error al inscribirse en el curso';
            
            if (errorMsg.includes('Already enrolled')) {
                alert(`❌ YA ESTÁS INSCRITO\n\nYa te encuentras inscrito en el curso:\n"${courseName}"\n\nVisita "Mis Cursos" en tu panel estudiantil.`);
            } else if (errorMsg.includes('not found')) {
                alert(`❌ CURSO NO DISPONIBLE\n\nEl curso seleccionado no está disponible en este momento.`);
            } else {
                alert(`❌ ERROR DE INSCRIPCIÓN\n\n${errorMsg}\n\nPor favor, intenta nuevamente.`);
            }
            
            console.error('Error en inscripción:', errorMsg);
        }
    } catch (error) {
        console.error('❌ Enrollment error:', error);
        
        if (error.message.includes('Sesión expirada')) {
            alert('⚠️ SESIÓN EXPIRADA\n\nTu sesión ha expirado. Por favor, inicia sesión nuevamente.');
            logout();
            showPage('login-page');
        } else if (error.message.includes('Failed to fetch')) {
            alert('🌐 ERROR DE CONEXIÓN\n\nNo se pudo conectar con el servidor.\n\nVerifica:\n1. Que el backend esté ejecutándose\n2. Tu conexión a internet\n3. Intenta recargar la página');
        } else {
            alert(`⚠️ ERROR DEL SISTEMA\n\n${error.message}\n\nPor favor, contacta al soporte técnico.`);
        }
    }
}

// Ver detalles del curso
function viewCourseDetails(courseId) {
    alert(`Detalles del curso ID: ${courseId}\n\nEsta funcionalidad se implementará en la versión completa.`);
}

// ==================== INICIALIZACIÓN ====================

// Inicializar la página
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 SMART YOUNG PEOPLE - Frontend inicializado');
    
    // Verificar si hay sesión guardada
    if (checkSession()) {
        console.log('✅ Sesión cargada desde localStorage');
        // Mostrar panel si ya estábamos ahí
        if (window.location.hash === '#student-panel') {
            showPage('student-panel');
        }
    } else {
        console.log('ℹ️ No hay sesión activa');
        showPage('home-page');
    }
    
    // Cargar cursos por defecto
    loadCourses();
});

//==================== FUNCIONES GLOBALES ====================
// Hacer las funciones disponibles globalmente
window.showPage = showPage;
window.showRegisterForm = showRegisterForm;
window.showLoginForm = showLoginForm;
window.showStudentSection = showStudentSection;
window.logout = logout;
window.enrollInCourse = enrollInCourse;
window.viewCourseDetails = viewCourseDetails;