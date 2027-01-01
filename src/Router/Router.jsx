import { Navigate, createBrowserRouter } from "react-router-dom";
import Root from "../Layouts/Root";
import Home from "../Pages/Home";
import Contact from "../Pages/Contact/Contact";
import Protfolio from "../Pages/Protfolio/Protfolio";
import AllTools from "../Pages/Tools/AllTools";
import ToolDetails from "../Pages/Tools/ToolDetails";
import NotFound from "../Pages/NotFound";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Root />,
    children: [
      {
        path: "/",
        element: <Home />,
      },
      {
        path: "/portfolio",
        element: <Protfolio />,
      },
      {
        path: "/tools",
        element: <AllTools />,
      },
      {
        path: "/store",
        element: <Navigate to="/tools" replace />,
      },
      {
        path: "/tools/:id",
        element: <ToolDetails />,
      },
      {
        path: "/contact",
        element: <Contact />,
      },
      {
        path: "/protfolio",
        element: <Navigate to="/portfolio" replace />,
      },
      {
        path: "*",
        element: <NotFound />,
      },
    ],
  },
]);
