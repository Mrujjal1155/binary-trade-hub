-- Drop and recreate the existing triggers to ensure they use the updated function
DROP TRIGGER IF EXISTS on_transaction_status_change_send_email ON public.transactions;
CREATE TRIGGER on_transaction_status_change_send_email
  AFTER UPDATE ON public.transactions
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION public.send_notification_email();

DROP TRIGGER IF EXISTS on_kyc_status_change_send_email ON public.kyc_submissions;
CREATE TRIGGER on_kyc_status_change_send_email
  AFTER UPDATE ON public.kyc_submissions
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION public.send_notification_email();