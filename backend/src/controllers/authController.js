import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { signAuthToken } from "../middleware/auth.js";
import { LIMITS, validateUsername } from "../utils/validators.js";

export async function register(req, res, next) {
  try {
    const usernameCheck = validateUsername(req.body?.username);
    if (!usernameCheck.ok) {
      return res.status(400).json({ error: usernameCheck.error });
    }

    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (password.length < LIMITS.PASSWORD_MIN) {
      return res.status(400).json({
        error: `Password must be at least ${LIMITS.PASSWORD_MIN} characters.`,
      });
    }

    const normalizedUsername = usernameCheck.value.toLowerCase();
    const existing = await User.findOne({ normalizedUsername });
    if (existing && !existing.isGuest) {
      return res.status(409).json({ error: "Username is already taken." });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    let user;
    if (existing && existing.isGuest) {
      existing.username = usernameCheck.value;
      existing.passwordHash = passwordHash;
      existing.isGuest = false;
      existing.lastSeen = new Date();
      user = await existing.save();
    } else {
      user = await User.create({
        username: usernameCheck.value,
        normalizedUsername,
        passwordHash,
        isGuest: false,
      });
    }

    const token = signAuthToken(user);
    return res.status(201).json({ user: user.toJSON(), token });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const usernameCheck = validateUsername(req.body?.username);
    if (!usernameCheck.ok) {
      return res.status(400).json({ error: usernameCheck.error });
    }

    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!password) {
      return res.status(400).json({ error: "Password is required." });
    }

    const normalizedUsername = usernameCheck.value.toLowerCase();
    const user = await User.findOne({ normalizedUsername }).select("+passwordHash");

    if (!user || !user.passwordHash) {
      return res.status(401).json({ error: "Invalid username or password." });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid username or password." });
    }

    user.lastSeen = new Date();
    await user.save();

    const token = signAuthToken(user);
    return res.json({ user: user.toJSON(), token });
  } catch (err) {
    return next(err);
  }
}

export async function guestSession(req, res, next) {
  try {
    const usernameCheck = validateUsername(req.body?.username);
    if (!usernameCheck.ok) {
      return res.status(400).json({ error: usernameCheck.error });
    }

    const normalizedUsername = usernameCheck.value.toLowerCase();
    const existing = await User.findOne({ normalizedUsername });

    if (existing && !existing.isGuest) {
      return res.status(409).json({
        error: "That username belongs to a registered account. Please log in or choose another name.",
      });
    }

    const user = existing
      ? await User.findByIdAndUpdate(
          existing._id,
          { username: usernameCheck.value, lastSeen: new Date() },
          { new: true }
        )
      : await User.create({
          username: usernameCheck.value,
          normalizedUsername,
          isGuest: true,
        });

    const token = signAuthToken(user);
    return res.status(200).json({ user: user.toJSON(), token });
  } catch (err) {
    return next(err);
  }
}

export async function getMe(req, res) {
  return res.json({ user: req.user.toJSON() });
}
