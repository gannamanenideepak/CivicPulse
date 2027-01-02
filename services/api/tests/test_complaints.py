import base64
import os
import unittest
from unittest.mock import patch

from fastapi import HTTPException

from app.complaints import ComplaintIn, submit_complaint, validate_image
from app.locations import LocationResult


class ComplaintSubmissionTests(unittest.TestCase):
    def test_photo_only_is_allowed(self):
        photo = b"\xff\xd8\xffsample-image\xff\xd9"
        payload = ComplaintIn(lat=17.385, lon=78.4867, image_mime="image/jpeg",
                              image_base64=base64.b64encode(photo).decode())
        self.assertEqual(validate_image(payload), (photo, "image/jpeg"))

    def test_mismatched_photo_is_rejected(self):
        payload = ComplaintIn(lat=17.385, lon=78.4867, image_mime="image/png",
                              image_base64=base64.b64encode(b"not a PNG").decode())
        with self.assertRaises(HTTPException) as error:
            validate_image(payload)
        self.assertEqual(error.exception.status_code, 422)

    def test_empty_report_is_rejected_before_location_or_database(self):
        payload = ComplaintIn(lat=17.385, lon=78.4867)
        with patch("app.complaints.resolve") as resolver, patch("app.complaints.get_engine") as engine:
            with self.assertRaises(HTTPException) as error:
                submit_complaint(payload, {"id": "citizen-id", "role": "citizen"})
        self.assertEqual(error.exception.status_code, 422)
        resolver.assert_not_called()
        engine.assert_not_called()

    def test_unverified_point_is_rejected_before_insert(self):
        payload = ComplaintIn(lat=17.385, lon=78.4867, description="Broken road")
        with patch("app.complaints.resolve", return_value=LocationResult(coverage="unsupported")), \
             patch("app.complaints.get_engine") as engine:
            with self.assertRaises(HTTPException) as error:
                submit_complaint(payload, {"id": "citizen-id", "role": "citizen"})
        self.assertEqual(error.exception.status_code, 403)
        engine.assert_not_called()

    def test_admin_cannot_submit(self):
        payload = ComplaintIn(lat=17.385, lon=78.4867, description="Broken road")
        with self.assertRaises(HTTPException) as error:
            submit_complaint(payload, {"id": "admin-id", "role": "admin"})
        self.assertEqual(error.exception.status_code, 403)

    def test_demo_is_rejected_in_production(self):
        payload = ComplaintIn(lat=16.5062, lon=80.648, demo_city="vijayawada", description="Test")
        with patch.dict(os.environ, {"APP_ENV": "production"}), patch("app.complaints.get_engine") as engine:
            with self.assertRaises(HTTPException) as error:
                submit_complaint(payload, {"id": "citizen-id", "role": "citizen"})
        self.assertEqual(error.exception.status_code, 404)
        engine.assert_not_called()


if __name__ == "__main__":
    unittest.main()
