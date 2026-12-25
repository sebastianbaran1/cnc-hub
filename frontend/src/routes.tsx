import App from "./App.tsx";
import AddListing from "./AddListing.tsx";
import Home from "./Home.tsx";
import Alert from "./Alert.tsx";
import Register from "./Register.tsx";
import Listings from "./Listings.tsx";
const routes = [
  {
    path: "/",
    element: <App />,
    children: [
      {
        index: true,
        element: <Home />,
      },
      { path: "/alert", element: <Alert /> },
      { path: "/listings", element: <Listings /> },
      { path: "/listing/add", element: <AddListing /> },
      { path: "/register", element: <Register /> },
    ],
  },
];

export default routes;
