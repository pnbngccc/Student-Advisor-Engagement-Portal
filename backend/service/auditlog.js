const { AuditLogs } = require("../model");

async function logAction(req, action, details = {}) {
  try {
    await AuditLogs.create({
      userId: req.user?.id || null, 
      action,
      details,
      userAgent: req.headers["user-agent"],
    });
  } catch (err) {
    console.error("Audit log error:", err);
  }
}

module.exports = { logAction };
