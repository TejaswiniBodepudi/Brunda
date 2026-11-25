"""Server-side Google Maps helpers with safe URL fallback (never leaks restricted API keys)."""
from __future__ import annotations

import logging
import math
from typing import Any
from urllib.parse import quote_plus

import requests
from django.conf import settings

logger = logging.getLogger(__name__)


def is_google_maps_configured() -> bool:
    key = (getattr(settings, "GOOGLE_MAPS_API_KEY", "") or "").strip()
    if not key:
        return False
    lower = key.lower()
    return not (lower.endswith("placeholder") or lower.startswith("your_"))


def build_maps_search_url(query: str) -> str:
    return f"https://www.google.com/maps/search/?api=1&query={quote_plus(query)}"


def build_maps_directions_url(origin: str, destination: str) -> str:
    return (
        "https://www.google.com/maps/dir/?api=1"
        f"&origin={quote_plus(origin)}"
        f"&destination={quote_plus(destination)}"
    )


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    p1 = math.radians(lat1)
    p2 = math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return round(2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a)), 2)


def geocode_address(query: str, city: str = "Guntur", state: str = "Andhra Pradesh") -> dict[str, Any]:
    cleaned_query = (query or "").strip()
    full_query = f"{cleaned_query}, {city}, {state}, India" if city.lower() not in cleaned_query.lower() else cleaned_query
    fallback_url = build_maps_search_url(full_query)

    if not is_google_maps_configured():
        return {
            "configured": False,
            "mode": "fallback",
            "formatted_address": full_query,
            "latitude": None,
            "longitude": None,
            "place_id": "",
            "google_maps_url": fallback_url,
        }

    try:
        resp = requests.get(
            "https://maps.googleapis.com/maps/api/geocode/json",
            params={"address": full_query, "region": "in", "key": settings.GOOGLE_MAPS_API_KEY},
            timeout=6,
        )
        data = resp.json() if resp.status_code == 200 else {}
        results = data.get("results") or []
        if data.get("status") == "OK" and results:
            top = results[0]
            loc = ((top.get("geometry") or {}).get("location")) or {}
            lat = loc.get("lat")
            lng = loc.get("lng")
            return {
                "configured": True,
                "mode": "google_maps",
                "formatted_address": top.get("formatted_address", full_query),
                "latitude": lat,
                "longitude": lng,
                "place_id": top.get("place_id", ""),
                "google_maps_url": build_maps_search_url(f"{lat},{lng}" if lat and lng else full_query),
            }
    except requests.RequestException as exc:
        logger.warning("Google Maps geocoding lookup failed cleanly: %s", exc)

    return {
        "configured": True,
        "mode": "fallback",
        "formatted_address": full_query,
        "latitude": None,
        "longitude": None,
        "place_id": "",
        "google_maps_url": fallback_url,
    }


def estimate_distance(
    origin: str,
    destination: str,
    origin_coords: tuple[float, float] | None = None,
    destination_coords: tuple[float, float] | None = None,
) -> dict[str, Any]:
    directions_url = build_maps_directions_url(origin, destination)

    if is_google_maps_configured():
        try:
            resp = requests.get(
                "https://maps.googleapis.com/maps/api/distancematrix/json",
                params={
                    "origins": origin,
                    "destinations": destination,
                    "units": "metric",
                    "mode": "driving",
                    "key": settings.GOOGLE_MAPS_API_KEY,
                },
                timeout=6,
            )
            data = resp.json() if resp.status_code == 200 else {}
            rows = data.get("rows") or []
            elements = (rows[0].get("elements") or []) if rows else []
            if data.get("status") == "OK" and elements and elements[0].get("status") == "OK":
                el = elements[0]
                distance_km = round((el.get("distance", {}).get("value", 0)) / 1000.0, 2)
                duration_min = max(1, round((el.get("duration", {}).get("value", 0)) / 60.0))
                return {
                    "configured": True,
                    "mode": "google_maps",
                    "origin": origin,
                    "destination": destination,
                    "distance_km": distance_km,
                    "duration_minutes": duration_min,
                    "directions_url": directions_url,
                }
        except requests.RequestException as exc:
            logger.warning("Google Distance Matrix failed cleanly: %s", exc)

    approx_km = None
    approx_min = None
    if origin_coords and destination_coords:
        approx_km = haversine_km(origin_coords[0], origin_coords[1], destination_coords[0], destination_coords[1])
        approx_min = max(5, round((approx_km / 22.0) * 60))  # Conservative Guntur urban traffic speed

    return {
        "configured": is_google_maps_configured(),
        "mode": "fallback",
        "origin": origin,
        "destination": destination,
        "distance_km": approx_km,
        "duration_minutes": approx_min,
        "directions_url": directions_url,
    }
