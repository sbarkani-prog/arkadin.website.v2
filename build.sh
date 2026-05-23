#!/bin/bash
# ════════════════════════════════════════════════
#  ARKADIN – Script de build et déploiement
#  Usage : ./build.sh [chemin-tomcat]
#  Exemple : ./build.sh /opt/apache-tomcat-9.0.118
# ════════════════════════════════════════════════

set -e

TOMCAT_HOME="${1:-/opt/apache-tomcat-9.0.118}"
APP_NAME="arkadin"
BUILD_DIR="$(pwd)/build"
CLASSES_DIR="$BUILD_DIR/WEB-INF/classes"

echo "► Vérification de l'environnement..."
command -v javac >/dev/null 2>&1 || { echo "ERREUR: javac introuvable. Installez JDK 11+"; exit 1; }
command -v jar   >/dev/null 2>&1 || { echo "ERREUR: jar introuvable. Installez JDK 11+"; exit 1; }

MAIL_JAR="$TOMCAT_HOME/lib/javax.mail.jar"
if [ ! -f "$MAIL_JAR" ]; then
  echo "► Téléchargement de JavaMail..."
  curl -L -o "$TOMCAT_HOME/lib/javax.mail.jar" \
    "https://repo1.maven.org/maven2/com/sun/mail/javax.mail/1.6.2/javax.mail-1.6.2.jar"
fi

ACTIVATION_JAR="$TOMCAT_HOME/lib/javax.activation.jar"
if [ ! -f "$ACTIVATION_JAR" ]; then
  echo "► Téléchargement de javax.activation (requis Java 9+)..."
  curl -L -o "$ACTIVATION_JAR" \
    "https://repo1.maven.org/maven2/com/sun/activation/javax.activation/1.2.0/javax.activation-1.2.0.jar"
fi

SERVLET_JAR="$TOMCAT_HOME/lib/servlet-api.jar"
[ -f "$SERVLET_JAR" ] || SERVLET_JAR="$TOMCAT_HOME/lib/catalina.jar"

echo "► Nettoyage du répertoire build..."
rm -rf "$BUILD_DIR"
mkdir -p "$CLASSES_DIR/ma/arkadin"

echo "► Compilation du servlet..."
javac -cp "$SERVLET_JAR:$MAIL_JAR" \
      -d "$CLASSES_DIR" \
      -encoding UTF-8 \
      WEB-INF/classes/ma/arkadin/ContactServlet.java

echo "► Copie des ressources statiques..."
cp index.html style.css app.js "$BUILD_DIR/"
cp -r WEB-INF/web.xml      "$BUILD_DIR/WEB-INF/"
cp    WEB-INF/email.properties "$BUILD_DIR/WEB-INF/"

echo "► Création du fichier WAR..."
cd "$BUILD_DIR"
jar -cvf "../${APP_NAME}.war" .
cd ..

echo "► Déploiement sur Tomcat (contexte ROOT)..."
sudo rm -rf "$TOMCAT_HOME/webapps/ROOT"
sudo rm -f  "$TOMCAT_HOME/webapps/ROOT.war"
sudo cp "${APP_NAME}.war" "$TOMCAT_HOME/webapps/ROOT.war"

echo ""
echo "✅ Déploiement terminé !"
echo "   Site accessible sur : http://localhost:8080/"
echo ""
echo "⚠️  N'oubliez pas de configurer WEB-INF/email.properties avant de déployer :"
echo "   - mail.from=votre-compte@gmail.com"
echo "   - mail.password=votre-app-password-gmail"
echo "   - mail.to=contact@arkadin.ma"
