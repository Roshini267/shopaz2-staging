import { applications, campaigns, complaints, coupons, notifications, returns, rewards } from './operations'
import { orders, settlements } from './orders'
import { products, reviews } from './products'
import { users } from './users'

/** Starting rows for each mutable collection. Names match future MongoDB collections. */
export const seeds = {
  users, products, reviews, orders, settlements, applications, complaints, returns, rewards, coupons, campaigns, notifications,
  enquiries: [],
}
