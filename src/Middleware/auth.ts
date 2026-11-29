const payload = jwt.verify(token, secret);

if (
  typeof payload === 'string' ||
  typeof payload.sub !== 'string' ||
  !['owner_admin', 'operational_admin', 'technician', 'augusto'].includes(
    String(payload.role)
  )
) {
  return res.status(401).json({
    error: 'Token inválido.'
  });
}

req.user = {
  id: payload.sub,
  role: payload.role as UserRole
};

next();