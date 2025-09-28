import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import dotenv from "dotenv";
import User from "../models/user.model.js";

dotenv.config();

const app = express();

app.use(morgan("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

const GOOGLE_OAUTH_URL = process.env.GOOGLE_OAUTH_URL; // https://accounts.google.com/o/oauth2/v2/auth
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const GOOGLE_ACCESS_TOKEN_URL = process.env.GOOGLE_ACCESS_TOKEN_URL; // https://oauth2.googleapis.com/token

const GOOGLE_CALLBACK_URL = "http://localhost:3000/google/callback";

const GOOGLE_OAUTH_SCOPES = [
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile",
];

// STEP 1: Redirect to Google OAuth consent screen
app.get("/", async (req, res) => {
  const state = "some_state"; // you can randomize this
  const scopes = GOOGLE_OAUTH_SCOPES.join(" ");
  const GOOGLE_OAUTH_CONSENT_SCREEN_URL = `${GOOGLE_OAUTH_URL}?client_id=${GOOGLE_CLIENT_ID}&redirect_uri=${GOOGLE_CALLBACK_URL}&access_type=offline&response_type=code&state=${state}&scope=${scopes}`;
  res.redirect(GOOGLE_OAUTH_CONSENT_SCREEN_URL);
});

// STEP 2: Handle Google callback
app.get("/google/callback", async (req, res) => {
  try {
    const { code } = req.query;

    // Exchange authorization code for tokens
    const tokenResponse = await fetch(GOOGLE_ACCESS_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: GOOGLE_CALLBACK_URL,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = await tokenResponse.json();

    const { access_token } = tokenData;
    if (!access_token) {
      return res.status(400).json({ error: "Failed to retrieve access token" });
    }

    // Fetch user profile from Google userinfo endpoint
    const userInfoResponse = await fetch(
      "https://www.googleapis.com/oauth2/v3/userinfo",
      {
        headers: { Authorization: `Bearer ${access_token}` },
      }
    );

    const userInfo = await userInfoResponse.json();
    console.log("User info:", userInfo);

    const { email, name, picture: avatar } = userInfo;

    // Find or create user
    let user = await User.findOne({ email }).select("-password");
    if (!user) {
      user = await User.create({ email, name, avatar });
    } else if (!user.avatar) {
      // If user exists but no avatar, update it
      user.avatar = avatar;
      await user.save();
    }

    // Generate JWT (custom function in your User model)
    const token = user.generateToken();

    return res.json({ user, token });
  } catch (err) {
    console.error("OAuth error:", err);
    return res.status(500).json({ error: "OAuth login failed" });
  }
});

export default app;
