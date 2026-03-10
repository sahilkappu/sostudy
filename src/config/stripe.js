import Stripe from "stripe";
import { STRIPE_SECRET_KEY } from "../constants/environment.js";

const stripe = new Stripe(STRIPE_SECRET_KEY);
export default stripe;
