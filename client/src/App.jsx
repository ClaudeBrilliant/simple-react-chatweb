import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Home from "./pages/home";
import Services from "./pages/services";
import About from "./pages/about";
import Footer from "./components/footer";
import Navbar from "./components/nav";
import Chat from "./pages/chat";

export default function App() {
  return (
    <Router>
      <div className="flex flex-col min-h-screen">
        <Navbar/>
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<Home/>} />
            <Route path="/about" element={<About/>} />
            <Route path="/services" element={<Services/>} />
            <Route path="/chat" element={<Chat />} />
          </Routes>
        </main>
        <Footer/>
      </div>
    </Router>
  );
}
