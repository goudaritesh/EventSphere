process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'test_secret_for_eventsphere_only';

const {
  protect,
  authorizeRoles,
} = require('../../src/middleware/authMiddleware');
const generateToken = require('../../src/utils/generateToken');
const User = require('../../src/models/User');

const createMockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('authMiddleware unit tests', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('protect', () => {
    it('returns 401 when Authorization header is missing', async () => {
      const req = { headers: {} };
      const res = createMockRes();
      const next = jest.fn();

      await protect(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(next).not.toHaveBeenCalled();
    });

    it('returns 401 when token is invalid', async () => {
      const req = { headers: { authorization: 'Bearer invalid.jwt.token' } };
      const res = createMockRes();
      const next = jest.fn();

      await protect(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(next).not.toHaveBeenCalled();
    });

    it('attaches user to req and calls next for a valid token', async () => {
      const fakeUser = {
        _id: '507f1f77bcf86cd799439011',
        email: 'ritesh@example.com',
        role: 'customer',
      };
      jest.spyOn(User, 'findById').mockResolvedValue(fakeUser);

      const token = generateToken(fakeUser._id, fakeUser.role);
      const req = { headers: { authorization: `Bearer ${token}` } };
      const res = createMockRes();
      const next = jest.fn();

      await protect(req, res, next);

      expect(User.findById).toHaveBeenCalledWith(fakeUser._id);
      expect(req.user).toEqual(fakeUser);
      expect(next).toHaveBeenCalledTimes(1);
    });

    it('forwards database errors to next(error) instead of masking them as 401', async () => {
      const dbError = new Error('MongoDB connection timed out');
      jest.spyOn(User, 'findById').mockRejectedValue(dbError);

      const token = generateToken('507f1f77bcf86cd799439011', 'customer');
      const req = { headers: { authorization: `Bearer ${token}` } };
      const res = createMockRes();
      const next = jest.fn();

      await protect(req, res, next);

      expect(res.status).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalledWith(dbError);
    });
  });

  describe('authorizeRoles', () => {
    it('returns 403 when user role is not permitted', () => {
      const middleware = authorizeRoles('admin');
      const req = { user: { role: 'customer' } };
      const res = createMockRes();
      const next = jest.fn();

      middleware(req, res, next);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(next).not.toHaveBeenCalled();
    });

    it('calls next when user role is permitted', () => {
      const middleware = authorizeRoles('admin');
      const req = { user: { role: 'admin' } };
      const res = createMockRes();
      const next = jest.fn();

      middleware(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
    });
  });
});
