import logging 
import os

def setup_logging():
    level = os.getenv("LOG_LEVEL", "INFO")
    logging.basicConfig(format='%(asctime)s %(levelname)s %(name)s %(message)s', level=level.upper(), datefmt='%m/%d/%Y %I:%M:%S %p')