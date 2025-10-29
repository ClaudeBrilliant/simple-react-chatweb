import { Link } from "react-router-dom";

export default function Home() {
  return (
    <section className="text-center p-10 bg-gray-50">
      <h2 className="text-4xl font-bold mb-4">Welcome to Realtime Chat</h2>
      <p className="max-w-xl mx-auto text-gray-600">
        Connect instantly with friends, family, and colleagues. Experience
        real-time communication like never before — fast, simple, and secure.
      </p>
      <Link
        to="/chat"
        className="mt-6 inline-block bg-orange-500 text-white px-6 py-2 rounded-lg hover:bg-orange-600"
      >
        Start Chatting
      </Link>
    </section>
  );
}
