import { firebase } from "./firebase";
import start from "./shared/app.js";
import stories from "./stories.js";
start("TravelVista", firebase, stories);

