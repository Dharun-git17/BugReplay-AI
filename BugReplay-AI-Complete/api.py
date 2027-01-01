"""Optional single-user, loopback-only report store. Never accepts a video."""
from pathlib import Path
import sqlite3
from contextlib import closing
from datetime import datetime, timezone
from fastapi import FastAPI, HTTPException, Response
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
import mimetypes
mimetypes.add_type('text/javascript', '.mjs')
mimetypes.add_type('text/javascript', '.js')
from pydantic import BaseModel, ConfigDict, Field
from starlette.middleware.trustedhost import TrustedHostMiddleware

ROOT = Path(__file__).resolve().parent
DB = ROOT / "reports.sqlite3"
app = FastAPI(title="BugReplay local reports")
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1","localhost","testserver"])

class Report(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    title: str = Field(min_length=1, max_length=200)
    markdown: str = Field(min_length=1, max_length=40000)

def connect():
    db = sqlite3.connect(DB)
    db.row_factory = sqlite3.Row
    db.execute("""CREATE TABLE IF NOT EXISTS reports(
        id INTEGER PRIMARY KEY, title TEXT NOT NULL, markdown TEXT NOT NULL, saved_at TEXT NOT NULL
    )""")
    return db

@app.post("/api/reports", status_code=201)
def create(report: Report):
    with closing(connect()) as db, db:
        row = db.execute("INSERT INTO reports(title,markdown,saved_at) VALUES(?,?,?)",
            (report.title, report.markdown, datetime.now(timezone.utc).isoformat()))
        return {"id":row.lastrowid}

@app.get("/api/reports")
def recent():
    with closing(connect()) as db:
        return [dict(row) for row in db.execute("SELECT id,title,saved_at FROM reports ORDER BY id DESC LIMIT 100")]

@app.get("/api/reports/{report_id}")
def show(report_id: int):
    with closing(connect()) as db:
        row=db.execute("SELECT * FROM reports WHERE id=?", (report_id,)).fetchone()
        if not row: raise HTTPException(404, "Report not found")
        return dict(row)

@app.delete("/api/reports/{report_id}", status_code=204)
def remove(report_id: int):
    with closing(connect()) as db, db:
        result=db.execute("DELETE FROM reports WHERE id=?", (report_id,))
        if not result.rowcount: raise HTTPException(404,"Report not found")
        return Response(status_code=204)

@app.get("/", response_class=HTMLResponse, include_in_schema=False)
@app.get("/index.html", response_class=HTMLResponse, include_in_schema=False)
def studio():
    html = (ROOT / "dist" / "index.html").read_text(encoding="utf-8")
    return html.replace("<body>", '<body data-storage="sqlite">', 1)

app.mount("/", StaticFiles(directory=ROOT/"dist", html=True), name="studio")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app,host="127.0.0.1",port=8000)
