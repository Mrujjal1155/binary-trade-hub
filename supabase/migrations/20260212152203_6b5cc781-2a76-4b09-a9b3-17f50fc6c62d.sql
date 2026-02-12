
-- Add trigger for KYC status changes
CREATE TRIGGER on_kyc_status_change_send_email
  AFTER UPDATE OF status ON public.kyc_submissions
  FOR EACH ROW
  WHEN (OLD.status = 'pending' AND NEW.status IN ('approved', 'rejected'))
  EXECUTE FUNCTION public.send_notification_email();
