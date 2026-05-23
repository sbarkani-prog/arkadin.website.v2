package ma.arkadin;

import javax.mail.*;
import javax.mail.internet.*;
import javax.servlet.*;
import javax.servlet.http.*;
import javax.servlet.annotation.*;
import java.io.*;
import java.util.Properties;

public class ContactServlet extends HttpServlet {

    private Properties emailProps;
    private String mailTo;
    private String mailFrom;
    private String mailPassword;

    @Override
    public void init() throws ServletException {
        emailProps = new Properties();
        try (InputStream in = getServletContext()
                .getResourceAsStream("/WEB-INF/email.properties")) {
            if (in == null) throw new ServletException("email.properties introuvable");
            emailProps.load(in);
        } catch (IOException e) {
            throw new ServletException("Erreur chargement email.properties", e);
        }

        mailTo       = emailProps.getProperty("mail.to");
        mailFrom     = emailProps.getProperty("mail.from");
        mailPassword = emailProps.getProperty("mail.password");
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp)
            throws ServletException, IOException {

        req.setCharacterEncoding("UTF-8");
        resp.setContentType("application/json;charset=UTF-8");

        String prenom  = sanitize(req.getParameter("fname"));
        String nom     = sanitize(req.getParameter("lname"));
        String email   = sanitize(req.getParameter("email"));
        String service = sanitize(req.getParameter("service"));
        String message = sanitize(req.getParameter("message"));

        // Validation basique
        if (prenom.isEmpty() || nom.isEmpty() || email.isEmpty() || message.isEmpty()) {
            resp.setStatus(400);
            resp.getWriter().write("{\"success\":false,\"error\":\"Champs obligatoires manquants\"}");
            return;
        }

        if (!email.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) {
            resp.setStatus(400);
            resp.getWriter().write("{\"success\":false,\"error\":\"Adresse email invalide\"}");
            return;
        }

        try {
            sendEmail(prenom, nom, email, service, message);
            resp.setStatus(200);
            resp.getWriter().write("{\"success\":true,\"message\":\"Message envoyé avec succès\"}");
        } catch (Exception e) {
            getServletContext().log("Erreur envoi email", e);
            resp.setStatus(500);
            resp.getWriter().write("{\"success\":false,\"error\":\"Erreur lors de l'envoi\"}");
        }
    }

    private void sendEmail(String prenom, String nom, String email,
                           String service, String message) throws MessagingException, java.io.UnsupportedEncodingException {

        Properties smtpProps = new Properties();
        smtpProps.put("mail.smtp.host",            emailProps.getProperty("mail.smtp.host"));
        smtpProps.put("mail.smtp.port",            emailProps.getProperty("mail.smtp.port"));
        smtpProps.put("mail.smtp.auth",            emailProps.getProperty("mail.smtp.auth"));
        smtpProps.put("mail.smtp.starttls.enable", emailProps.getProperty("mail.smtp.starttls"));
        smtpProps.put("mail.smtp.ssl.protocols",   "TLSv1.2");

        Session session = Session.getInstance(smtpProps, new Authenticator() {
            @Override
            protected PasswordAuthentication getPasswordAuthentication() {
                return new PasswordAuthentication(mailFrom, mailPassword);
            }
        });

        String fromName = emailProps.getProperty("mail.from.name", "ARKADIN Website");
        String subject  = "Nouveau contact ARKADIN – " + prenom + " " + nom;

        String body = buildEmailBody(prenom, nom, email, service, message);

        MimeMessage msg = new MimeMessage(session);
        msg.setFrom(new InternetAddress(mailFrom, fromName, "UTF-8"));
        msg.setRecipient(Message.RecipientType.TO, new InternetAddress(mailTo));
        msg.setReplyTo(new Address[]{ new InternetAddress(email, prenom + " " + nom, "UTF-8") });
        msg.setSubject(subject, "UTF-8");
        msg.setContent(body, "text/html;charset=UTF-8");

        Transport.send(msg);
    }

    private String buildEmailBody(String prenom, String nom, String email,
                                  String service, String message) {
        String serviceLabel = (service == null || service.isEmpty()) ? "Non précisé" : service;
        return "<!DOCTYPE html><html><head><meta charset='UTF-8'>" +
               "<style>" +
               "body{font-family:Arial,sans-serif;background:#f8fafc;margin:0;padding:20px}" +
               ".card{max-width:580px;margin:0 auto;background:#fff;border-radius:12px;" +
               "box-shadow:0 4px 20px rgba(0,0,0,0.08);overflow:hidden}" +
               ".header{background:linear-gradient(135deg,#2563eb,#8b5cf6);padding:28px 32px}" +
               ".header h1{color:#fff;margin:0;font-size:20px;font-weight:700}" +
               ".header p{color:rgba(255,255,255,0.8);margin:4px 0 0;font-size:13px}" +
               ".body{padding:32px}" +
               ".row{margin-bottom:20px}" +
               ".label{font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;" +
               "color:#94a3b8;margin-bottom:4px}" +
               ".value{font-size:15px;color:#1e293b;font-weight:500}" +
               ".message-box{background:#f8fafc;border-left:3px solid #2563eb;padding:16px;" +
               "border-radius:4px;font-size:14px;color:#475569;line-height:1.7;white-space:pre-wrap}" +
               ".footer{background:#f1f5f9;padding:16px 32px;font-size:12px;color:#94a3b8;" +
               "text-align:center}" +
               "</style></head><body>" +
               "<div class='card'>" +
               "<div class='header'>" +
               "<h1>Nouveau message de contact</h1>" +
               "<p>Reçu via le formulaire ARKADIN</p>" +
               "</div>" +
               "<div class='body'>" +
               "<div class='row'><div class='label'>Nom complet</div>" +
               "<div class='value'>" + prenom + " " + nom + "</div></div>" +
               "<div class='row'><div class='label'>Email</div>" +
               "<div class='value'><a href='mailto:" + email + "' style='color:#2563eb'>" + email + "</a></div></div>" +
               "<div class='row'><div class='label'>Service concerné</div>" +
               "<div class='value'>" + serviceLabel + "</div></div>" +
               "<div class='row'><div class='label'>Message</div>" +
               "<div class='message-box'>" + message.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;") + "</div></div>" +
               "</div>" +
               "<div class='footer'>ARKADIN · contact@arkadin.ma · Maroc</div>" +
               "</div></body></html>";
    }

    private String sanitize(String val) {
        return (val == null) ? "" : val.trim();
    }
}
