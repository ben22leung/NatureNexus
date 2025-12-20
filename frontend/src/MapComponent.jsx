import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";

// pinpoint icon
const parkIcon = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

function MapComponent({ parks }) {
  if (!parks || parks.length === 0) {
    return <div className="map-placeholder">No parks to display.</div>;
  }
  // default center = first park or USA center
  const defaultCenter = parks.length > 0
   ? [Number(parks[0].latitude), Number(parks[0].longitude)]
   : [39.8283, -98.5795];

  return (
    <MapContainer
      center={defaultCenter}
      zoom={5}
      style={{ height: "80vh", width: "100%", borderRadius: "8px" }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {parks.map((park) => (
        <Marker
          key={park.id}
          position={[park.latitude, park.longitude]}
          icon={parkIcon}
        >
          <Popup>
            <strong>{park.fullName}</strong>
            <br />
            {park.states}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}

export default MapComponent;
