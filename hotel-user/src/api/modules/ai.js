import request from '@/api/request'

export function chatWithAi(data) {
  return request.post('/ai/chat', data, { timeout: 70000 })
}

export function chatWithCustomerService(data) {
  return request.post('/ai/customer-service', data, { timeout: 70000 })
}

export function getReviewSummary(hotelId) {
  return request.get(`/ai/review-summary/${hotelId}`)
}
