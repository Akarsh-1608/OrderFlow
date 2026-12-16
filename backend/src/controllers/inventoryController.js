import { getLowStockProducts, listInventoryLogs } from '../services/inventoryService.js';

export async function getInventoryLogsHandler(req, res) {
  const result = await listInventoryLogs(req.query);

  res.status(200).json({
    success: true,
    data: result,
  });
}

export async function getLowStockHandler(_req, res) {
  const products = await getLowStockProducts();

  res.status(200).json({
    success: true,
    data: { products },
  });
}
