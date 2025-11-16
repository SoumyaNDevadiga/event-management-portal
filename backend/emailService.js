const Brevo = require('@getbrevo/brevo');

// Configure Brevo API client
const apiInstance = new Brevo.TransactionalEmailsApi();
apiInstance.apiClient.authentications['api-key'].apiKey = process.env.BREVO_API_KEY;

// This must be an email address you have verified in your Brevo account
const SENDER_EMAIL = process.env.SENDER_EMAIL; 
const SENDER_NAME = 'Event Management Portal';

/**
 * Sends a welcome email to a newly registered user.
 */
async function sendWelcomeEmail(toEmail, toName) {
  const sendSmtpEmail = new Brevo.SendSmtpEmail();

  sendSmtpEmail.to = [{ email: toEmail, name: toName }];
  sendSmtpEmail.sender = { email: SENDER_EMAIL, name: SENDER_NAME };
  sendSmtpEmail.subject = 'Welcome to the Event Portal!';
  sendSmtpEmail.htmlContent = `
    <html>
    <body>
      <h1 style="color: #6366f1;">Welcome, ${toName}!</h1>
      <p>Thank you for registering at the Event Management Portal.</p>
      <p>You can now browse and register for all our upcoming events.</p>
    </body>
    </html>
  `;

  try {
    const data = await apiInstance.sendTransacEmail(sendSmtpEmail);
    console.log('Welcome email sent successfully. API response:', data);
  } catch (error) {
    console.error('Error sending welcome email:', error.message || error);
    throw error;
  }
}

/**
 * Sends an event registration confirmation email.
 */
async function sendEventConfirmationEmail(toEmail, toName, event) {
  const sendSmtpEmail = new Brevo.SendSmtpEmail();

  sendSmtpEmail.to = [{ email: toEmail, name: toName }];
  sendSmtpEmail.sender = { email: SENDER_EMAIL, name: SENDER_NAME };
  sendSmtpEmail.subject = `Confirmation: You are registered for ${event.title}!`;
  sendSmtpEmail.htmlContent = `
    <html>
    <body>
      <h1 style="color: #6366f1;">Registration Confirmed, ${toName}!</h1>
      <p>You have successfully registered for the following event:</p>
      
      <h2 style="color: #333;">${event.title}</h2>
      <p><strong>Date:</strong> ${new Date(event.event_date).toLocaleDateString()}</p>
      <p><strong>Time:</strong> ${event.event_time}</p>
      <p><strong>Venue:</strong> ${event.venue}</p>
      
      <p>We look forward to seeing you there!</p>
    </body>
    </html>
  `;

   try {
    const data = await apiInstance.sendTransacEmail(sendSmtpEmail);
    console.log('Event confirmation email sent successfully. API response:', data);
  } catch (error) {
    console.error('Error sending event confirmation email:', error.message || error);
    throw error;
  }
}

// Export the functions
module.exports = {
  sendWelcomeEmail,
  sendEventConfirmationEmail
};