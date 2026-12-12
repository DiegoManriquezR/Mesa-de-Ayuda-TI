# Mesa de Ayuda TI

Aplicación web de ejemplo para registrar, asignar y dar seguimiento a solicitudes de soporte informático.

## Tecnologías
- Python 3.11+
- Flask (backend y API REST)
- SQLAlchemy (ORM)
- SQLite por defecto para comenzar sin instalar un servidor
- PostgreSQL opcional mediante Docker Compose
- HTML, CSS y JavaScript (frontend)

## Funcionalidades
- Crear tickets de soporte.
- Listar y buscar tickets.
- Filtrar por estado y prioridad.
- Ver el detalle de un ticket.
- Cambiar estado, prioridad y técnico asignado.
- Panel con estadísticas.
- Datos de demostración opcionales.

## Ejecutar localmente (SQLite)

```bash
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate

pip install -r requirements.txt
python seed.py
python app.py
```

Abre http://127.0.0.1:5000

Si no ejecutas `seed.py`, la aplicación parte vacía. Para cargar datos de ejemplo ejecuta `python seed.py`.

## Ejecutar con PostgreSQL (opcional)

1. Copia `.env.example` a `.env`.
2. En `.env`, deja la URL de ejemplo o ajusta usuario/contraseña.
3. Ejecuta:

```bash
docker compose up -d db
pip install -r requirements.txt
python seed.py
python app.py
```

La aplicación usa SQLite si `DATABASE_URL` no está definida. Para PostgreSQL:

```env
DATABASE_URL=postgresql+psycopg://mesa:mesa_dev@localhost:5432/mesa_ayuda
```

## API REST

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/tickets` | Listar tickets. Admite `q`, `status`, `priority` |
| POST | `/api/tickets` | Crear ticket |
| GET | `/api/tickets/<id>` | Ver ticket |
| PATCH | `/api/tickets/<id>` | Actualizar estado, prioridad o asignación |
| GET | `/api/stats` | Estadísticas del panel |
| GET | `/api/health` | Estado de la API |

### Ejemplo: crear ticket

```bash
curl -X POST http://127.0.0.1:5000/api/tickets \
  -H "Content-Type: application/json" \
  -d '{
    "title": "No puedo conectarme a Wi-Fi",
    "description": "El notebook no detecta la red de la oficina.",
    "requester": "Camila Soto",
    "category": "Redes",
    "priority": "Alta"
  }'
```

### Ejemplo: cambiar estado

```bash
curl -X PATCH http://127.0.0.1:5000/api/tickets/1 \
  -H "Content-Type: application/json" \
  -d '{"status": "En progreso", "assignee": "Soporte TI"}'
```

## Estructura

```text
mesa_ayuda_ti/
├── app.py
├── models.py
├── seed.py
├── requirements.txt
├── docker-compose.yml
├── .env.example
├── templates/
│   └── index.html
└── static/
    ├── app.js
    └── styles.css
```

## Mejoras recomendadas para convertirlo en proyecto de portafolio
1. Agregar autenticación y roles (solicitante, técnico, administrador).
2. Incorporar historial de cambios y comentarios.
3. Adjuntar imágenes o archivos a los tickets.
4. Añadir pruebas automatizadas con pytest.
5. Implementar paginación y exportación CSV.
6. Desplegarlo en un servicio cloud y documentar la API con OpenAPI.

## Nota de seguridad
Este es un proyecto educativo. Antes de usarlo en producción, agrega autenticación, autorización, protección CSRF, límites de solicitudes, validación más estricta, migraciones de base de datos, HTTPS, copias de seguridad y gestión segura de secretos.
