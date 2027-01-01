import tempfile, unittest
from pathlib import Path
from fastapi.testclient import TestClient
import api

class ReportTests(unittest.TestCase):
    def setUp(self):
        folder=tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        old=api.DB
        self.addCleanup(setattr,api,"DB",old)
        api.DB=Path(folder.name)/"tmp.sqlite3"
        self.c=TestClient(api.app)
    def test_storage(self):
        p="/api/reports"
        self.assertEqual(self.c.get(p).json(),[])
        r=self.c.post(p,json={"title":"Didn't refresh","markdown":"3 items; $160 instead of $240."})
        self.assertEqual(r.status_code,201)
        self.assertEqual(self.c.get(p).json()[0]["title"],"Didn't refresh")
        key=p+"/"+str(r.json()["id"])
        self.assertIn("$240",self.c.get(key).json()["markdown"])
        self.assertEqual(self.c.delete(key).status_code,204)
        self.assertEqual(self.c.get(key).status_code,404)
    def test_validation(self):
        self.assertEqual(self.c.post("/api/reports",json={"title":"x","markdown":"ok","video":"blocked"}).status_code,422)
        self.assertEqual(self.c.post("/api/reports",json={"title":"","markdown":"ok"}).status_code,422)
    def test_frontend(self):
        self.assertIn("BugReplay",self.c.get("/").text)
        self.assertIn('data-storage="sqlite"',self.c.get("/").text)
        self.assertIn('id="capture"',self.c.get("/").text)
        self.assertIn('javascript',self.c.get("/capture.mjs").headers['content-type'])
        self.assertIn('id="snapshot"',self.c.get("/manual.html").text)
        for path in ["cart.mp4","cart.webm","lib/eng.traineddata","lib/worker.min.js","analysis.mjs","cart.html"]:
            self.assertEqual(self.c.get("/"+path).status_code,200)
        self.assertEqual(self.c.get("/reports.sqlite3").status_code,404)

