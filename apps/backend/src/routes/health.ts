import { Router } from 'express';

const router = Router();

router.get('/', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'SlopWatch Backend',
    version: '0.1.0',
  });
});

export default router;
