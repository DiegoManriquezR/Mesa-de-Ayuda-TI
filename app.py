import os
from flask import Flask, jsonify, render_template, request
from dotenv import load_dotenv
from sqlalchemy import or_
from models import db, Ticket

load_dotenv()

STATUSES = {"Abierto", "En progreso", "En espera", "Resuelto", "Cerrado"}
PRIORITIES = {"Baja", "Media", "Alta", "Crítica"}
CATEGORIES = {"Hardware", "Software", "Redes", "Accesos", "Otro"}

def create_app():
    app = Flask(__name__)
    app.config["SECRET_KEY"] = os.getenv("SECRET_KEY", "dev-only-change-me")
    app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv("DATABASE_URL", "sqlite:///mesa_ayuda.db")
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    db.init_app(app)

    with app.app_context():
        db.create_all()

    @app.get("/")
    def home():
        return render_template("index.html")

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok", "service": "mesa-ayuda-ti"})

    @app.get("/api/stats")
    def stats():
        tickets = Ticket.query.all()
        return jsonify({
            "total": len(tickets),
            "open": sum(t.status == "Abierto" for t in tickets),
            "progress": sum(t.status == "En progreso" for t in tickets),
            "waiting": sum(t.status == "En espera" for t in tickets),
            "resolved": sum(t.status in {"Resuelto", "Cerrado"} for t in tickets),
            "critical": sum(t.priority == "Crítica" and t.status not in {"Resuelto", "Cerrado"} for t in tickets),
        })

    @app.get("/api/tickets")
    def list_tickets():
        query = Ticket.query
        q = request.args.get("q", "").strip()
        status = request.args.get("status", "").strip()
        priority = request.args.get("priority", "").strip()

        if q:
            like = f"%{q}%"
            query = query.filter(or_(
                Ticket.title.ilike(like),
                Ticket.description.ilike(like),
                Ticket.requester.ilike(like),
                Ticket.category.ilike(like),
            ))
        if status in STATUSES:
            query = query.filter_by(status=status)
        if priority in PRIORITIES:
            query = query.filter_by(priority=priority)

        tickets = query.order_by(Ticket.created_at.desc()).all()
        return jsonify([t.to_dict() for t in tickets])

    @app.post("/api/tickets")
    def create_ticket():
        data = request.get_json(silent=True) or {}
        required = ["title", "description", "requester", "category"]
        missing = [field for field in required if not str(data.get(field, "")).strip()]
        if missing:
            return jsonify({"error": "Faltan campos obligatorios", "fields": missing}), 400
        if len(data["title"].strip()) > 120:
            return jsonify({"error": "El título no puede superar 120 caracteres"}), 400
        category = data["category"].strip()
        priority = data.get("priority", "Media")
        if category not in CATEGORIES:
            return jsonify({"error": "Categoría no válida"}), 400
        if priority not in PRIORITIES:
            return jsonify({"error": "Prioridad no válida"}), 400

        ticket = Ticket(
            title=data["title"].strip(),
            description=data["description"].strip(),
            requester=data["requester"].strip(),
            category=category,
            priority=priority,
            status="Abierto",
        )
        db.session.add(ticket)
        db.session.commit()
        return jsonify(ticket.to_dict()), 201

    @app.get("/api/tickets/<int:ticket_id>")
    def get_ticket(ticket_id):
        ticket = db.session.get(Ticket, ticket_id)
        if not ticket:
            return jsonify({"error": "Ticket no encontrado"}), 404
        return jsonify(ticket.to_dict())

    @app.patch("/api/tickets/<int:ticket_id>")
    def update_ticket(ticket_id):
        ticket = db.session.get(Ticket, ticket_id)
        if not ticket:
            return jsonify({"error": "Ticket no encontrado"}), 404
        data = request.get_json(silent=True) or {}

        if "status" in data:
            if data["status"] not in STATUSES:
                return jsonify({"error": "Estado no válido"}), 400
            ticket.status = data["status"]
        if "priority" in data:
            if data["priority"] not in PRIORITIES:
                return jsonify({"error": "Prioridad no válida"}), 400
            ticket.priority = data["priority"]
        if "assignee" in data:
            ticket.assignee = str(data["assignee"]).strip()[:100] or None

        db.session.commit()
        return jsonify(ticket.to_dict())

    @app.errorhandler(404)
    def not_found(_error):
        if request.path.startswith("/api/"):
            return jsonify({"error": "Recurso no encontrado"}), 404
        return "Página no encontrada", 404

    return app

app = create_app()

if __name__ == "__main__":
    app.run(debug=True)
