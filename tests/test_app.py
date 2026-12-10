import copy
import json
import os
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from src import app as app_module


class TeacherAuthorizationTests(unittest.TestCase):
    def setUp(self):
        self.original_activities = copy.deepcopy(app_module.activities)
        app_module.activities.clear()
        app_module.activities.update(copy.deepcopy(self.original_activities))
        self.credentials = {"coach": "test-password"}
        self.environment = patch.dict(
            os.environ,
            {"TEACHER_CREDENTIALS": json.dumps(self.credentials)},
        )
        self.environment.start()
        self.client = TestClient(app_module.app)

    def tearDown(self):
        self.client.close()
        self.environment.stop()
        app_module.activities.clear()
        app_module.activities.update(self.original_activities)

    def test_students_can_view_activities_without_signing_in(self):
        response = self.client.get("/activities")

        self.assertEqual(response.status_code, 200)
        self.assertIn("Chess Club", response.json())

    def test_only_authenticated_teachers_can_change_registrations(self):
        signup_url = "/activities/Chess%20Club/signup?email=new-student%40mergington.edu"
        unregister_url = "/activities/Chess%20Club/unregister?email=michael%40mergington.edu"

        self.assertEqual(self.client.post(signup_url).status_code, 401)
        self.assertEqual(self.client.delete(unregister_url).status_code, 401)

        invalid_login = self.client.post(
            "/auth/login",
            auth=("coach", "wrong-password"),
        )
        self.assertEqual(invalid_login.status_code, 401)

        login = self.client.post(
            "/auth/login",
            auth=("coach", self.credentials["coach"]),
        )
        self.assertEqual(login.status_code, 200)

        signup = self.client.post(
            signup_url,
            auth=("coach", self.credentials["coach"]),
        )
        self.assertEqual(signup.status_code, 200)
        self.assertIn(
            "new-student@mergington.edu",
            self.client.get("/activities").json()["Chess Club"]["participants"],
        )

        unregister = self.client.delete(
            unregister_url,
            auth=("coach", self.credentials["coach"]),
        )
        self.assertEqual(unregister.status_code, 200)
        self.assertNotIn(
            "michael@mergington.edu",
            self.client.get("/activities").json()["Chess Club"]["participants"],
        )

    def test_missing_teacher_configuration_fails_closed(self):
        with patch.dict(os.environ, {"TEACHER_CREDENTIALS": ""}):
            response = self.client.post(
                "/auth/login",
                auth=("coach", self.credentials["coach"]),
            )

        self.assertEqual(response.status_code, 503)
