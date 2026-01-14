import os
import re
import sys
import logging
from flask import Flask, send_from_directory
from pathlib import Path
from dotenv import load_dotenv
from flask_cors import CORS

# 先加载环境变量
_project_root = Path(__file__).parent.parent
_env_file = _project_root / '.env'
load_dotenv(dotenv_path=_env_file, override=True)

# 然后再导入配置类
from config import Config

from controllers.echo_controller import echo_bp
from controllers.upload_controller import template_bp
from controllers.ai_controller import ai_bp


def configuration():
    """
    初始化环境
    """
    app = Flask(__name__)
    app.config.from_object(Config)

    backend_dir = os.path.dirname(os.path.abspath(__file__))
    project_root = os.path.dirname(backend_dir)
    upload_folder = os.path.join(project_root, 'uploads')
    os.makedirs(upload_folder, exist_ok=True)
    app.config['UPLOAD_FOLDER'] = upload_folder

    # CORS configuration (parse from environment)
    raw_cors = os.getenv('CORS_ORIGINS', 'http://localhost:3000')
    if raw_cors.strip() == '*':
        cors_origins = '*'
    else:
        cors_origins = [o.strip() for o in raw_cors.split(',') if o.strip()]
    app.config['CORS_ORIGINS'] = cors_origins

    CORS(app, origins=cors_origins)

    log_level = getattr(logging, app.config['LOG_LEVEL'], logging.INFO)
    logging.basicConfig(
        level=log_level,
        format="%(asctime)s [%(levelname)s] %(name)s - %(message)s",
        handlers=[logging.StreamHandler(sys.stdout)],
    )
    
    app.register_blueprint(echo_bp)
    app.register_blueprint(template_bp)
    app.register_blueprint(ai_bp)

    with app.app_context():pass

    @app.route('/health')
    def health_check():
        return {'status': 'ok', 'message': 'API is running'}
    
    @app.route('/api/files/<path:filename>')
    def serve_file(filename):
        return send_from_directory(app.config['UPLOAD_FOLDER'], filename)
        
    return app


app = configuration()


def main():
    debug = os.getenv('FLASK_ENV', 'development') == 'development'
    port = int(os.getenv('PORT', 23000))
    logging.info(f"Starting server on port {port} in {'开发' if debug else '生产'} mode")
    app.run(host='0.0.0.0',port=port, debug=debug, use_reloader=False)

if __name__ == "__main__":
    main()
