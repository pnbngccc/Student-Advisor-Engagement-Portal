const { User } = require("../model");
const jwt = require("jsonwebtoken");
const verifyToken = (req, res, next) => {
  const token = req.headers["authorization"]?.split(" ")[1];
  console.log("Headers:", req.headers.authorization);

  if (!token) {
    console.log("No token provided");
    return res.status(401).json({ message: "Not Authenticated!" });
  }

  jwt.verify(token, process.env.SECRET_JWT, async (err, payload) => {
    if (err) {
      console.log("Token verification failed:", err.message);
      return res.status(403).json({ message: "Token is not valid!" });
    }

    console.log("Token verified successfully");

    try {
      const user = await User.findByPk(payload.id);

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      req.userId = user.id;
      req.user = user;
      req.isAdmin = user.role === "admin";

      next();
    } catch (dbError) {
      console.error("Error loading user:", dbError);
      return res.status(500).json({ message: "Internal server error" });
    }
  });
};
module.exports = verifyToken;
