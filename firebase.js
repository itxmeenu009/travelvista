import { createPublisher } from "./shared/firebase.js";

export const firebase = createPublisher("travelvista", import.meta.env);

