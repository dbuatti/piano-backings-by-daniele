import { Link } from "react-router-dom";
import Header from "@/components/Header";
import Seo from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Home } from "lucide-react";

const NotFound = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#FDFCF7]">
      <Seo
        title="Page Not Found | Piano Backings by Daniele"
        description="This page doesn't exist. Browse custom piano backing tracks and the backing track library instead."
        noindex
      />
      <Header />
      <main className="flex-grow flex items-center justify-center px-4 pt-24 pb-12">
        <div className="text-center max-w-md">
          <p className="text-8xl font-black text-primary mb-2">404</p>
          <h1 className="text-2xl font-black text-primary mb-3">
            Page not found
          </h1>
          <p className="text-gray-500 mb-8">
            The page you're looking for doesn't exist or has been moved.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button asChild className="h-11 px-6 bg-primary hover:bg-primary/90 text-white font-bold rounded-full">
              <Link to="/">
                <Home className="h-4 w-4" />
                Return to Home
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-11 px-6 font-bold rounded-full border-primary/20 bg-transparent">
              <Link to="/shop">Browse the Shop</Link>
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default NotFound;