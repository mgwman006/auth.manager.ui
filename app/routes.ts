import Account from "./components/auth/Account";
import Auth from "./components/auth/Auth";
import LogIn from "./components/auth/LogIn";
import Register from "./components/auth/Register";
import ResetPassword from "./components/auth/ResetPassword";
import UserProfile from "./components/auth/UserProfile";
import VerifyOtp from "./components/auth/VerifyOtp";

const routes = [
  {
    path: "/",
    Component: Auth,
    children:[
      {
        path:"",
        Component: Account
      },
      {
        path:"login",
        Component: LogIn
      },
      {
        path:"register",
        Component: Register
      },
      {
        path:"verify-otp",
        Component: VerifyOtp
      },
      {
        path:"reset-password",
        Component: ResetPassword
      },
      {
        path:"user",
        Component: UserProfile
      }
    ]
  }
];

export default routes;
