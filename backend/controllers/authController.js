const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { User, Mentors, Students, AuditLogs } = require("../model");
const speakeasy = require("speakeasy");
const QRCode = require("qrcode");
const { logAction } = require("../service/auditlog");

// Lấy audit logs (chỉ admin mới xem được)
const getAuditLogs = async (req, res) => {
  try {
    if (!req.isAdmin) {
      return res.status(403).json({ message: "Forbidden: Admin only" });
    }

    const logs = await AuditLogs.findAll({
      include: [{ model: User, attributes: ["id", "email", "role"] }],
      order: [["createdAt", "DESC"]],
    });

    res.status(200).json(logs);
  } catch (err) {
    console.error("Lỗi khi lấy AuditLog:", err);
    res.status(500).json({ message: "Server error" });
  }
};

//  Login bước 1: check email + password
const loginStep1 = async (req, res) => {
  const { email, password, role } = req.body;

  if (!email || !password) {
    return res
      .status(400)
      .json({ message: "Tên đăng nhập và mật khẩu là bắt buộc." });
  }

  const gmailRegex = /^[a-zA-Z0-9._%+-]+@gmail\.com$/;

  if (!gmailRegex.test(email)) {
    return res.status(400).json({
      message: "Email phải có định dạng hợp lệ.",
    });
  }

  try {
    const user = await User.findOne({
      where: { email },
      include: [
        { model: Mentors, as: "mentor" },
        { model: Students, as: "student" },
      ],
    });

    if (!user) {
      await logAction(req, "LOGIN_FAILED_NO_USER", { email });
      return res
        .status(404)
        .json({ message: "Email chưa được đăng ký trong hệ thống." });
    }
    if (role && user.role !== role) {
      await logAction(req, "LOGIN_ROLE_MISMATCH", {
        email,
        selectedRole: role,
      });

      return res.status(403).json({
        message: `Tài khoản này không có quyền đăng nhập với vai trò "${role}".`,
      });
    }
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      await logAction(req, "LOGIN_FAILED_WRONG_PASSWORD", { email });
      return res.status(401).json({ message: "Mật khẩu không đúng." });
    }

    if (!user.is2FAEnabled) {
      const token = jwt.sign(
        { id: user.id, role: user.role, isAdmin: user.role === "admin" },
        process.env.SECRET_JWT,
        { expiresIn: "7d" }
      );

      const { password: userPassword, ...userInfo } = user.get({ plain: true });
      await logAction(req, "LOGIN_SUCCESS", { email });

      return res.status(200).json({
        token,
        id: user.id,
        role: user.role,
        message: "Đăng nhập thành công.",
        user: userInfo,
      });
    }

    return res.status(200).json({
      require2FA: true,
      userId: user.id,
      message: "Vui lòng nhập mã OTP để hoàn tất đăng nhập.",
    });
  } catch (error) {
    console.error("Error during login step 1:", error);
    return res.status(500).json({ message: "Đã xảy ra lỗi." });
  }
};

//  Login bước 2: xác minh OTP
const loginStep2 = async (req, res) => {
  const { userId, token2FA } = req.body;

  if (!userId || !token2FA) {
    console.log("Thiếu userId hoặc token2FA");
    return res.status(400).json({ message: "Thiếu userId hoặc mã OTP." });
  }

  try {
    const user = await User.findByPk(userId);
    if (!user) {
      console.log("Không tìm thấy user trong DB");
      return res.status(404).json({ message: "User not found." });
    }

    console.log("Found user:", {
      id: user.id,
      email: user.email,
      is2FAEnabled: user.is2FAEnabled,
      twoFASecret: user.twoFASecret,
    });

    const verified = speakeasy.totp.verify({
      secret: user.twoFASecret,
      encoding: "base32",
      token: token2FA,
      window: 1,
    });

    if (!verified) {
      await logAction(req, "LOGIN_2FA_FAILED", { email: user.email });

      return res.status(401).json({ message: "Mã OTP không hợp lệ" });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role, isAdmin: user.role === "admin" },
      process.env.SECRET_JWT,
      { expiresIn: "7d" }
    );

    const { password: userPassword, ...userInfo } = user.get({ plain: true });

    await logAction(req, "LOGIN_2FA_SUCCESS", { email: user.email });
    return res.status(200).json({
      token,
      id: user.id,
      role: user.role,
      message: "Đăng nhập thành công.",
      user: userInfo,
    });
  } catch (error) {
    console.error("Lỗi trong loginStep2:", error);
    return res.status(500).json({ message: "Đã xảy ra lỗi." });
  }
};

const logout = async (req, res) => {
  await logAction(req, "LOGOUT", {});
  res.status(200).json({ message: "Logout Successful" });
};

// Tạo secret + QR code
const enable2FA = async (req, res) => {
  try {
    const userId = req.user?.id || req.userId;
    const user = await User.findByPk(userId);

    if (!user) return res.status(404).json({ message: "User not found" });

    const secret = speakeasy.generateSecret({
      name: `Advisr (${user.email})`,
    });

    const qrDataURL = await QRCode.toDataURL(secret.otpauth_url);

    await logAction(req, "ENABLE_2FA_REQUESTED", {});

    user.twoFASecret = secret.base32;
    await user.save();

    res.status(200).json({
      qrCode: qrDataURL,
      secret: secret.base32,
      message: "Đã tạo mã QR và secret 2FA tạm thời.",
    });
  } catch (error) {
    console.error("Enable 2FA error:", error);
    res.status(500).json({ message: "Có lỗi khi bật 2FA" });
  }
};

//  Xác thực OTP và KÍCH HOẠT 2FA
const verify2FASetup = async (req, res) => {
  const { token, secret } = req.body;
  const userId = req.user?.id || req.userId;

  try {
    const user = await User.findByPk(userId);
    if (!user) {
      console.log("User not found in DB");
      return res.status(404).json({ message: "User not found" });
    }

    const secretToUse = secret || user.twoFASecret;

    if (!secretToUse) {
      console.warn("Không có secret để verify!");
      return res.status(400).json({ message: "Thiếu secret để xác thực" });
    }

    const verified = speakeasy.totp.verify({
      secret: secretToUse,
      encoding: "base32",
      token,
      window: 2,
    });

    if (verified) {
      user.twoFASecret = secretToUse;
      user.is2FAEnabled = true;
      await user.save();

      await logAction(req, "ENABLE_2FA_SUCCESS", {});

      console.log("Saved user after enable 2FA:", {
        id: user.id,
        email: user.email,
        is2FAEnabled: user.is2FAEnabled,
      });

      return res
        .status(200)
        .json({ message: "2FA đã được kích hoạt thành công" });
    } else {
      await logAction(req, "ENABLE_2FA_FAILED", {});

      return res.status(400).json({ message: "Mã 2FA không hợp lệ" });
    }
  } catch (error) {
    console.error("Error in verify2FASetup:", error);
    return res.status(500).json({ message: "Đã xảy ra lỗi server" });
  }
};

const get2FAStatus = async (req, res) => {
  try {
    const user = await User.findByPk(req.userId);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ is2FAEnabled: user.is2FAEnabled });
  } catch (err) {
    console.error("Lỗi khi lấy trạng thái 2FA:", err);
    res.status(500).json({ message: "Lỗi server" });
  }
};

module.exports = {
  loginStep1,
  loginStep2,
  logout,
  enable2FA,
  verify2FASetup,
  get2FAStatus,
  getAuditLogs,
};
