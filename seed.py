from app import app
from models import db, Ticket

examples = [
    dict(title="Notebook no se conecta a Wi-Fi", description="El equipo no detecta la red inalámbrica de la oficina.", requester="Camila Soto", category="Redes", priority="Alta", status="Abierto"),
    dict(title="Instalar Microsoft Office", description="Solicito instalación y activación de la suite de oficina.", requester="Jorge Pérez", category="Software", priority="Media", status="En progreso", assignee="Soporte TI"),
    dict(title="Teclado con teclas defectuosas", description="Varias teclas no responden correctamente.", requester="Valentina Rojas", category="Hardware", priority="Baja", status="Resuelto", assignee="Mesa de ayuda"),
    dict(title="Restablecer acceso al correo", description="No puedo iniciar sesión en mi cuenta institucional.", requester="Diego Muñoz", category="Accesos", priority="Crítica", status="En espera", assignee="Administrador"),
]

with app.app_context():
    db.create_all()
    if Ticket.query.count() == 0:
        for item in examples:
            db.session.add(Ticket(**item))
        db.session.commit()
        print("Datos de demostración cargados.")
    else:
        print("La base de datos ya contiene tickets; no se agregaron duplicados.")
