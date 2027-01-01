import os
import unittest
from unittest.mock import MagicMock, patch

from fastapi import HTTPException

from app.locations import demo_point, resolve


class LocationGateTests(unittest.TestCase):
    def test_demo_is_disabled_in_production(self):
        with patch.dict(os.environ, {"APP_ENV": "production"}):
            with self.assertRaises(HTTPException) as error:
                demo_point("vijayawada")
            self.assertEqual(error.exception.status_code, 404)
            with self.assertRaises(HTTPException) as error:
                resolve(16.5062, 80.6480, "vijayawada")
            self.assertEqual(error.exception.status_code, 404)

    def test_demo_pin_outside_sample_area_is_rejected_before_database(self):
        with patch.dict(os.environ, {"APP_ENV": "development"}), patch("app.locations.get_engine") as engine:
            result = resolve(15.8281, 78.0373, "vijayawada")
            self.assertEqual(result.coverage, "unsupported")
            engine.assert_not_called()

    def test_unverified_real_location_fails_closed(self):
        connection = MagicMock()
        connection.execute.return_value.mappings.return_value.first.return_value = None
        engine = MagicMock()
        engine.connect.return_value.__enter__.return_value = connection
        with patch("app.locations.get_engine", return_value=engine):
            result = resolve(17.3850, 78.4867, None)
        self.assertEqual(result.coverage, "unsupported")
        self.assertEqual(result.bins, [])
        query = str(connection.execute.call_args.args[0])
        self.assertIn("boundary_verified = true", query)
        self.assertIn("w.is_demo = false", query)
        self.assertIn("ST_Covers(c.boundary", query)
        self.assertIn("ST_Covers(w.boundary", query)


if __name__ == "__main__":
    unittest.main()
