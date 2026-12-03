function sensitiveFields(userDoc, token) {
  const user = userDoc.toObject ? userDoc.toObject() : { ...userDoc };

  delete user.password;
  delete user.__v;

  if (token) {
    user.token = token;
  }

  return user;
}

module.exports = sensitiveFields;
