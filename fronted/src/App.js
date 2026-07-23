import { BrowserRouter, Route, Routes } from "react-router-dom";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import AnnouncementBar from "./component/AnnouncementBar";
import Navbar from "./component/Navbar";
import Footer from "./component/Footer";
import Home from "./page/Home.jsx";;

function App() {
  return (
    <BrowserRouter>
      <AnnouncementBar />
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
      </Routes>
      <Footer />
    </BrowserRouter>
  );
}
export default App;
