const services = [
  {
    title: "Global Chat Rooms",
    desc: "Join public rooms and talk with everyone in real time.",
  },
  {
    title: "Private Messaging",
    desc: "Send direct messages securely to other users.",
  },
  {
    title: "File Sharing",
    desc: "Easily share photos, videos, and documents instantly.",
  },
  {
    title: "Realtime Notifications",
    desc: "Get notified immediately for new messages or reactions.",
  },
];

export default function Services() {
  return (
    <section className="p-8 bg-white">
      <h2 className="text-3xl font-bold text-center mb-8">Our Services</h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
        {services.map((s, i) => (
          <div
            key={i}
            className="border border-gray-200 p-6 rounded-xl shadow-sm hover:shadow-md transition"
          >
            <h3 className="text-xl font-semibold mb-2">{s.title}</h3>
            <p className="text-gray-600 text-sm">{s.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
