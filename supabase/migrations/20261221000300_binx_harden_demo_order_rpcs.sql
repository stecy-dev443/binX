-- Prevent direct client mutation of order rows. All order state changes go
-- through owner-scoped RPCs that reserve/release balances transactionally.
revoke insert,update on public.demo_trading_orders from authenticated;
grant select on public.demo_trading_orders to authenticated;

-- These functions validate auth.uid() explicitly and run with table-owner rights
-- so the client cannot bypass balance reservation by writing order rows directly.
alter function public.submit_demo_pending_order(text,text,text,numeric,numeric) security definer;
alter function public.cancel_demo_pending_order(uuid) security definer;
alter function public.process_demo_pending_orders(text,numeric) security definer;
revoke all on function public.submit_demo_pending_order(text,text,text,numeric,numeric) from public,anon;
revoke all on function public.cancel_demo_pending_order(uuid) from public,anon;
revoke all on function public.process_demo_pending_orders(text,numeric) from public,anon;
grant execute on function public.submit_demo_pending_order(text,text,text,numeric,numeric) to authenticated;
grant execute on function public.cancel_demo_pending_order(uuid) to authenticated;
grant execute on function public.process_demo_pending_orders(text,numeric) to authenticated;