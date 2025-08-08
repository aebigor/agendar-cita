# Sistema de Citas para Taller Mecánico

Esta aplicación web permite agendar citas en un taller mecánico utilizando la API de Google Calendar para gestionar las fechas y horarios disponibles.

## Características

- Autenticación con Google para acceder al calendario
- Formulario para agendar citas con información del cliente y servicio requerido
- Visualización de citas programadas
- Verificación de disponibilidad de horarios
- Confirmación de cita por correo electrónico

## Requisitos Previos

Para utilizar esta aplicación, necesitas:

1. Una cuenta de Google
2. Crear un proyecto en [Google Cloud Platform](https://console.cloud.google.com/)
3. Habilitar la API de Google Calendar
4. Crear credenciales (API Key y OAuth Client ID)

## Configuración

1. Clona o descarga este repositorio
2. Abre el archivo `js/config.js` y reemplaza los valores de `API_KEY` y `CLIENT_ID` con tus propias credenciales:

```javascript
const API_KEY = 'TU_API_KEY';
const CLIENT_ID = 'TU_CLIENT_ID';
```

### Obtener Credenciales de Google

1. Ve a [Google Cloud Console](https://console.cloud.google.com/)
2. Crea un nuevo proyecto o selecciona uno existente
3. En el menú lateral, ve a "APIs y Servicios" > "Biblioteca"
4. Busca y habilita "Google Calendar API"
5. Ve a "APIs y Servicios" > "Credenciales"
6. Crea una API Key y un ID de cliente OAuth 2.0 para aplicación web
7. Para el ID de cliente OAuth, configura los orígenes JavaScript autorizados con la URL donde se alojará tu aplicación (por ejemplo, `http://localhost` para desarrollo local)

## Uso

1. Abre la aplicación en un navegador web
2. Haz clic en "Iniciar Sesión con Google" y autoriza el acceso
3. Completa el formulario con los datos del cliente y selecciona fecha y hora disponible
4. Haz clic en "Agendar Cita"
5. Se mostrará una confirmación y se enviará un correo electrónico al cliente

## Estructura del Proyecto

- `index.html`: Página principal de la aplicación
- `css/styles.css`: Estilos de la aplicación
- `js/app.js`: Lógica principal y funcionalidad del calendario
- `js/config.js`: Configuración de la API de Google Calendar

## Personalización

Puedes personalizar la aplicación modificando:

- Los servicios disponibles en el formulario (en `index.html`)
- Los horarios disponibles (variable `AVAILABLE_HOURS` en `app.js`)
- La duración de las citas (variable `APPOINTMENT_DURATION` en `app.js`)
- Los estilos visuales (en `styles.css`)