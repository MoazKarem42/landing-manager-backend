const SALT_ROUNDS = Number(process.env.BCRYPT_SALT_ROUNDS) || 10;
const DEFAULT_PAGINATION = { page: 1, limit: 10 };

const SHIPPING_PRICE = 50;
const TAX_PRICE = 0;

const PAYMOB_BASE_URL = "https://accept.paymob.com";

const WEEKDAYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

module.exports = {
  SALT_ROUNDS,
  DEFAULT_PAGINATION,
  SHIPPING_PRICE,
  TAX_PRICE,
  PAYMOB_BASE_URL,
  WEEKDAYS,
};
