const appError = require("../utils/app.error");
const { ERROR } = require("../utils/http.status");

/**
 * Tenant Scope Middleware
 * 
 * Must be used AFTER authenticate middleware.
 * Enforces clinicId-based data isolation by:
 * 1. Validating that the user has a clinicId (or is superadmin)
 * 2. Setting req.clinicId and req.tenantFilter for downstream services
 * 3. Enforcing clinicId on req.query so list operations cannot bypass tenant boundaries
 * 4. Auto-injecting clinicId into req.body for create/update operations
 */
const tenantScope = (req, res, next) => {
  const clinicId = req.user?.clinicId;

  if (!clinicId) {
    if (req.user?.role === "superadmin") {
      const explicitClinicId =
        req.headers["x-clinic-id"] ||
        req.query.clinicId ||
        req.body?.clinicId;
      req.clinicId = explicitClinicId;
      req.tenantFilter = explicitClinicId ? { clinicId: explicitClinicId } : {};
      return next();
    }
    const error = appError.createError(
      ERROR,
      "Clinic context is missing. Access denied.",
      403,
    );
    return next(error);
  }

  // Set tenant context for services
  req.clinicId = clinicId;
  req.tenantFilter = { clinicId };
  req.query.clinicId = clinicId;

  // Auto-inject clinicId into request body for create/update operations
  if (req.body && typeof req.body === "object" && ["POST", "PUT", "PATCH"].includes(req.method)) {
    req.body.clinicId = clinicId;
  }

  next();
};

module.exports = tenantScope;
