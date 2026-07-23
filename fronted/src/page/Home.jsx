import Collections from "../component/Collections";
import CustomersReviews from "../component/CustomersReviews";
import Features from "../component/Features";
import HeroSection from "../component/HeroSection";
import NewArrivalCollection from "../component/NewArrivalCollection";
import NewArrivals from "../component/NewArrivals";
import NewPerfume from "../component/NewPerfume";
import PureAttarCollection from "../component/PureAttarCollection";
import VisitShop from "../component/VisitShop";

const Home = () => {
  return (
    <main id="main-content">
      <HeroSection />
      <Features />
      <Collections />
      <NewArrivalCollection/>
      <PureAttarCollection />
      <NewPerfume />
      <NewArrivals />
      <CustomersReviews/>
      <VisitShop/>
    </main>
  );
};

export default Home;
