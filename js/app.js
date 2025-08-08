// Variables globales
let tokenClient;
let gapiInited = false;
let gisInited = false;

// Horarios disponibles para citas (de 9:00 AM a 6:00 PM)
const AVAILABLE_HOURS = [
    '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'
];

// Duración de cada cita en minutos
const APPOINTMENT_DURATION = 60;

// Inicialización de la aplicación
document.addEventListener('DOMContentLoaded', initializeApp);

function initializeApp() {
    // Inicializar la API de Google
    gapiLoaded();
    gisLoaded();
    
    // Event listeners
    document.getElementById('authorize-button').addEventListener('click', handleAuthClick);
    document.getElementById('signout-button').addEventListener('click', handleSignoutClick);
    document.getElementById('appointment-form').addEventListener('submit', handleAppointmentSubmit);
    document.getElementById('new-appointment').addEventListener('click', resetForm);
    document.getElementById('date').addEventListener('change', loadAvailableHours);
    
    // Establecer fecha mínima como hoy
    const today = new Date();
    const formattedDate = today.toISOString().split('T')[0];
    document.getElementById('date').min = formattedDate;
}

// Inicializar la biblioteca GAPI
function gapiLoaded() {
    gapi.load('client', initializeGapiClient);
}

async function initializeGapiClient() {
    await gapi.client.init({
        apiKey: API_KEY,
        discoveryDocs: ['https://www.googleapis.com/discovery/v1/apis/calendar/v3/rest'],
    });
    gapiInited = true;
    maybeEnableButtons();
}

// Inicializar la biblioteca GIS
function gisLoaded() {
    tokenClient = google.accounts.oauth2.initTokenClient({
        client_id: CLIENT_ID,
        scope: 'https://www.googleapis.com/auth/calendar',
        callback: '', // Será definido más tarde
    });
    gisInited = true;
    maybeEnableButtons();
}

function maybeEnableButtons() {
    if (gapiInited && gisInited) {
        document.getElementById('authorize-button').disabled = false;
    }
}

// Manejo de autenticación
function handleAuthClick() {
    tokenClient.callback = async (resp) => {
        if (resp.error !== undefined) {
            throw resp;
        }
        document.getElementById('authorize-button').style.display = 'none';
        document.getElementById('signout-button').style.display = 'inline-block';
        document.getElementById('auth-section').style.display = 'none';
        document.getElementById('calendar-section').style.display = 'flex';
        
        // Cargar el calendario después de la autenticación
        loadCalendar();
    };

    if (gapi.client.getToken() === null) {
        tokenClient.requestAccessToken({prompt: 'consent'});
    } else {
        tokenClient.requestAccessToken({prompt: ''});
    }
}

function handleSignoutClick() {
    const token = gapi.client.getToken();
    if (token !== null) {
        google.accounts.oauth2.revoke(token.access_token);
        gapi.client.setToken('');
        document.getElementById('authorize-button').style.display = 'inline-block';
        document.getElementById('signout-button').style.display = 'none';
        document.getElementById('auth-section').style.display = 'block';
        document.getElementById('calendar-section').style.display = 'none';
        document.getElementById('confirmation').style.display = 'none';
    }
}

// Cargar el calendario
async function loadCalendar() {
    try {
        const response = await gapi.client.calendar.events.list({
            'calendarId': 'primary',
            'timeMin': (new Date()).toISOString(),
            'showDeleted': false,
            'singleEvents': true,
            'maxResults': 10,
            'orderBy': 'startTime'
        });

        // Verificar si la respuesta y result existen
        if (!response || !response.result) {
            throw new Error('La respuesta de la API es inválida');
        }
        
        const events = response.result.items || [];
        const calendarDiv = document.getElementById('calendar');
        calendarDiv.innerHTML = '';

        if (events.length > 0) {
            const ul = document.createElement('ul');
            ul.className = 'event-list';
            
            events.forEach(event => {
                const li = document.createElement('li');
                const start = event.start.dateTime || event.start.date;
                const formattedDate = new Date(start).toLocaleString();
                li.textContent = `${event.summary} - ${formattedDate}`;
                ul.appendChild(li);
            });
            
            calendarDiv.appendChild(ul);
        } else {
            calendarDiv.innerHTML = '<p>No hay citas programadas próximamente.</p>';
        }
    } catch (err) {
        console.error('Error al cargar el calendario:', err);
        document.getElementById('calendar').innerHTML = '<p>Error al cargar el calendario. Por favor, intenta de nuevo.</p>';
    }
}

// Cargar horas disponibles basadas en la fecha seleccionada
async function loadAvailableHours() {
    const dateInput = document.getElementById('date');
    const timeSelect = document.getElementById('time');
    
    // Limpiar opciones actuales
    timeSelect.innerHTML = '<option value="">Selecciona una hora</option>';
    
    if (!dateInput.value) return;
    
    const selectedDate = new Date(dateInput.value);
    
    try {
        // Obtener eventos para la fecha seleccionada
        const timeMin = new Date(selectedDate);
        timeMin.setHours(0, 0, 0, 0);
        
        const timeMax = new Date(selectedDate);
        timeMax.setHours(23, 59, 59, 999);
        
        const response = await gapi.client.calendar.events.list({
            'calendarId': 'primary',
            'timeMin': timeMin.toISOString(),
            'timeMax': timeMax.toISOString(),
            'showDeleted': false,
            'singleEvents': true,
            'orderBy': 'startTime'
        });

        // Verificar si la respuesta y result existen
        if (!response || !response.result) {
            throw new Error('La respuesta de la API es inválida');
        }
        
        const events = response.result.items || [];
        const bookedTimes = events.map(event => {
            const start = new Date(event.start.dateTime || event.start.date);
            return start.getHours() + ':00';
        });

        // Filtrar horas disponibles
        const availableHours = AVAILABLE_HOURS.filter(time => {
            const [hours] = time.split(':');
            const formattedTime = `${hours}:00`;
            return !bookedTimes.includes(formattedTime);
        });

        // Agregar horas disponibles al selector
        availableHours.forEach(time => {
            const option = document.createElement('option');
            option.value = time;
            option.textContent = time;
            timeSelect.appendChild(option);
        });
    } catch (err) {
        console.error('Error al cargar horas disponibles:', err);
        timeSelect.innerHTML = '<option value="">Error al cargar horas</option>';
    }
}

// Manejar envío del formulario de cita
async function handleAppointmentSubmit(e) {
    e.preventDefault();
    
    const name = document.getElementById('name').value;
    const email = document.getElementById('email').value;
    const phone = document.getElementById('phone').value;
    const service = document.getElementById('service').value;
    const date = document.getElementById('date').value;
    const time = document.getElementById('time').value;
    const notes = document.getElementById('notes').value;
    
    if (!name || !email || !phone || !service || !date || !time) {
        alert('Por favor, completa todos los campos requeridos.');
        return;
    }
    
    // Crear evento en Google Calendar
    try {
        const startDateTime = new Date(`${date}T${time}`);
        const endDateTime = new Date(startDateTime.getTime() + APPOINTMENT_DURATION * 60000);
        
        const event = {
            'summary': `Cita: ${service} - ${name}`,
            'description': `Servicio: ${service}\nNombre: ${name}\nEmail: ${email}\nTeléfono: ${phone}\nNotas: ${notes}`,
            'start': {
                'dateTime': startDateTime.toISOString(),
                'timeZone': Intl.DateTimeFormat().resolvedOptions().timeZone
            },
            'end': {
                'dateTime': endDateTime.toISOString(),
                'timeZone': Intl.DateTimeFormat().resolvedOptions().timeZone
            },
            'attendees': [
                {'email': email}
            ],
            'reminders': {
                'useDefault': false,
                'overrides': [
                    {'method': 'email', 'minutes': 24 * 60},
                    {'method': 'popup', 'minutes': 30}
                ]
            }
        };

        const request = gapi.client.calendar.events.insert({
            'calendarId': 'primary',
            'resource': event,
            'sendUpdates': 'all'
        });

        const response = await new Promise((resolve, reject) => {
            request.execute(resp => {
                if (resp.error) {
                    reject(resp.error);
                } else {
                    resolve(resp);
                }
            });
        });

        // Mostrar confirmación
        showConfirmation(name, email, phone, service, startDateTime);
        
        // Recargar calendario
        loadCalendar();
    } catch (err) {
        console.error('Error al agendar la cita:', err);
        alert('Error al agendar la cita. Por favor, intenta de nuevo.');
    }
}

// Mostrar confirmación de cita
function showConfirmation(name, email, phone, service, dateTime) {
    const detailsDiv = document.getElementById('appointment-details');
    const formattedDate = dateTime.toLocaleString();
    
    detailsDiv.innerHTML = `
        <p><strong>Nombre:</strong> ${name}</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Teléfono:</strong> ${phone}</p>
        <p><strong>Servicio:</strong> ${service}</p>
        <p><strong>Fecha y Hora:</strong> ${formattedDate}</p>
    `;
    
    document.getElementById('calendar-section').style.display = 'none';
    document.getElementById('confirmation').style.display = 'block';
}

// Resetear formulario para nueva cita
function resetForm() {
    document.getElementById('appointment-form').reset();
    document.getElementById('confirmation').style.display = 'none';
    document.getElementById('calendar-section').style.display = 'flex';
    loadAvailableHours();
}