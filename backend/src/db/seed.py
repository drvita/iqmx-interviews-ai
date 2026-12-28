import os
import sys

# Ensure backend/src is in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '../../')))

from src.core.security import hash_password
from src.db.session import Base, SessionLocal, engine
from src.models import CandidateCV, Interview, InterviewMessage, JobProfile, Partner, Profile, Role, Session, User


def seed_db():
    # 1. Protect production environment from accidental runs
    app_env = os.getenv("APP_ENV", "development").lower()
    is_prod = app_env == "production" or os.getenv("PRODUCTION", "false").lower() == "true"
    
    if is_prod:
        print("\n" + "="*70)
        print("  WARNING: YOU ARE RUNNING THIS SEED SCRIPT IN A PRODUCTION ENVIRONMENT!")
        print("  THIS ACTION WILL COMPLETELY WIPE ALL DATA FROM THE DATABASE!")
        print("="*70 + "\n")
        confirm = input("Are you absolutely sure you want to proceed? (Type 'yes' to confirm): ")
        if confirm.strip().lower() != "yes":
            print("Database seeding aborted.")
            return

    print("Dropping existing database tables...")
    Base.metadata.drop_all(bind=engine)
    
    # Enable pgvector extension
    with engine.connect() as connection:
        from sqlalchemy import text
        connection.execute(text("CREATE EXTENSION IF NOT EXISTS vector;"))
        connection.commit()
        
    print("Creating database tables...")
    Base.metadata.create_all(bind=engine)
    print("Starting database seeding...")
    db = SessionLocal()
    try:
        # 2. Clear tables by default (in reverse dependency order to satisfy foreign keys)
        print("Cleaning up database tables before seeding...")
        db.query(InterviewMessage).delete()
        db.query(Interview).delete()
        db.query(JobProfile).delete()
        db.query(CandidateCV).delete()
        db.query(Session).delete()
        db.query(Profile).delete()
        db.query(User).delete()
        db.query(Partner).delete()
        db.query(Role).delete()
        db.commit()

        # 3. Seed Partners
        partner = Partner(name="TalentFlow AI")
        db.add(partner)
        db.commit()
        db.refresh(partner)
        print(f"Created partner: {partner.name}")

        # 4. Seed Roles
        roles_data = [
            {"name": "Admin", "description": "System Administrator"},
            {"name": "Interviewer", "description": "Conducts technical interviews"},
            {"name": "Candidate", "description": "Job Candidate undergoing interviews"}
        ]
        
        roles_map = {}
        for role_in in roles_data:
            role = Role(name=role_in["name"], description=role_in["description"])
            db.add(role)
            db.commit()
            db.refresh(role)
            print(f"Created role: {role.name}")
            roles_map[role.name] = role.id

        # 5. Seed Users
        users_data = [
            {
                "email": "admin@example.com",
                "full_name": "Admin User",
                "role_name": "Admin",
                "password": "Password.01#",
                "is_active": True
            },
            {
                "email": "interviewer@example.com",
                "full_name": "Interviewer User",
                "role_name": "Interviewer",
                "password": "Password.01#",
                "is_active": True
            },
            {
                "email": "candidate@example.com",
                "full_name": "Candidate User",
                "role_name": "Candidate",
                "password": "Password.01#",
                "is_active": True
            }
        ]
        
        users_map = {}
        for user_in in users_data:
            role_id = roles_map[user_in["role_name"]]
            partner_id = partner.id if user_in["role_name"] == "Interviewer" else None
            user = User(
                role_id=role_id,
                partner_id=partner_id,
                full_name=user_in["full_name"],
                email=user_in["email"],
                password_hash=hash_password(user_in["password"]),
                is_active=user_in["is_active"]
            )
            db.add(user)
            db.commit()
            db.refresh(user)
            print(f"Created user: {user.email} (Role: {user_in['role_name']})")
            users_map[user_in["role_name"]] = user.id

        # 6. Seed Job Profiles
        if is_prod:
            print("Production environment detected. Skipping Job Profiles and Candidate CV seeding.")
            print("Database seeding completed successfully!")
            return

        interviewer_id = users_map["Interviewer"]
        job_profiles_data = [
            {
                "title": "Python Backend Developer (FastAPI)",
                "description": (
                    "# Python Backend Developer (FastAPI)\n\n"
                    "## Role Overview\n"
                    "We are looking for a highly skilled Python Backend Developer specialized in FastAPI, PostgreSQL, and Docker to join our engineering team.\n\n"
                    "## Requirements\n"
                    "- Solid experience with Python (3.9+) and FastAPI.\n"
                    "- Strong SQL knowledge, SQLAlchemy 2.0, and PostgreSQL.\n"
                    "- Experience containerizing applications with Docker.\n"
                    "- Excellent communication and English skills.\n\n"
                    "## Benefits & Details\n"
                    "- **Salary**: $45,000 - $60,000 MXN gross per month.\n"
                    "- **Schedule**: Monday to Friday, 9:00 AM to 6:00 PM (100% remote).\n"
                    "- **Benefits**: Law benefits, private health insurance, and high-end equipment provided."
                ),
                "short_description": "Desarrollador backend experto en FastAPI y Python.",
                "max_messages": 8,
                "system_prompt": (
                    "You are a professional backend engineer interviewer. The interview must be conducted in English. "
                    "Evaluate the candidate's proficiency in Python, FastAPI, SQLAlchemy, and Docker. "
                    "Important: If the candidate displays a complete lack of knowledge in any core requirement "
                    "(e.g., doesn't know what Python or FastAPI is), politely terminate the interview immediately. "
                    "Keep the conversation focused on technical aspects."
                )
            },
            {
                "title": "Hotel Administrative Manager",
                "description": (
                    "# Hotel Administrative Manager\n\n"
                    "## Role Overview\n"
                    "We are looking for an experienced Hotel Administrative Manager to lead the operations, administration, and guest relations of our luxury boutique hotel.\n\n"
                    "## Requirements\n"
                    "- Degree in Hospitality Management, Business Administration, or related field.\n"
                    "- Minimum 3 years of experience in administrative management in the hotel industry.\n"
                    "- Knowledge of accounting, budgeting, and inventory control.\n"
                    "- Fluent in English (conversational and written).\n\n"
                    "## Benefits & Details\n"
                    "- **Salary**: $30,000 - $40,000 MXN gross per month + performance bonuses.\n"
                    "- **Schedule**: Shift-based schedule (includes weekends), 48 hours per week (on-site).\n"
                    "- **Benefits**: Subsidized meals, local transport allowance, and law benefits."
                ),
                "short_description": "Gerente administrativo para hotel boutique de lujo.",
                "max_messages": 8,
                "system_prompt": (
                    "You are an expert hospitality interviewer. The interview must be conducted in English. "
                    "Evaluate the candidate's skills in hotel operations, accounting, budgeting, staff management, and guest relations. "
                    "Important: If the candidate shows a complete lack of familiarity with hospitality management or basic accounting, "
                    "politely terminate the interview immediately. Focus on administrative scenarios."
                )
            },
            {
                "title": "Senior React/Next.js Frontend Engineer",
                "description": (
                    "# Senior React/Next.js Frontend Engineer\n\n"
                    "## Role Overview\n"
                    "We are looking for a Senior Frontend Engineer to build premium, high-performance web applications using React, Next.js, and Tailwind CSS.\n\n"
                    "## Requirements\n"
                    "- Strong expertise in React, Next.js (App Router), and TypeScript.\n"
                    "- Experience with CSS frameworks (Tailwind) and responsive design.\n"
                    "- Understanding of Web Vitals, performance tuning, and SSR/RSC patterns.\n"
                    "- Excellent English communication skills.\n\n"
                    "## Benefits\n"
                    "- **Salary**: $50,000 - $70,000 MXN gross per month.\n"
                    "- **Remote**: 100% remote."
                ),
                "short_description": "Desarrollador frontend senior experto en React y Next.js.",
                "max_messages": 8,
                "system_prompt": "You are a senior frontend developer interviewer. Evaluate React, Next.js, TypeScript, and modern styling architectures."
            },
            {
                "title": "Data Scientist & Machine Learning Engineer",
                "description": (
                    "# Data Scientist & Machine Learning Engineer\n\n"
                    "## Role Overview\n"
                    "Join our data team to design, build, and deploy predictive models and Machine Learning pipelines using Python and PyTorch.\n\n"
                    "## Requirements\n"
                    "- Strong experience in Python, Pandas, NumPy, and Scikit-Learn.\n"
                    "- Experience building deep learning models using PyTorch or TensorFlow.\n"
                    "- Solid understanding of statistics, SQL, and data pipelines.\n\n"
                    "## Benefits\n"
                    "- **Salary**: $55,000 - $75,000 MXN gross per month."
                ),
                "short_description": "Científico de datos experto en Machine Learning y modelado predictivo.",
                "max_messages": 8,
                "system_prompt": "You are an AI/Data Science interviewer. Evaluate candidates on statistics, machine learning algorithms, Pandas, and PyTorch."
            },
            {
                "title": "Node.js/TypeScript Backend Developer",
                "description": (
                    "# Node.js/TypeScript Backend Developer\n\n"
                    "## Role Overview\n"
                    "We need a backend developer to build scalable microservices and APIs using Node.js, NestJS, and Prisma ORM.\n\n"
                    "## Requirements\n"
                    "- Proficient in Node.js, TypeScript, and Express or NestJS.\n"
                    "- Experience with SQL databases (PostgreSQL) and ORMs (Prisma, TypeORM).\n"
                    "- Experience designing RESTful APIs and event-driven microservices.\n\n"
                    "## Benefits\n"
                    "- **Salary**: $40,000 - $55,000 MXN gross per month."
                ),
                "short_description": "Desarrollador backend especializado en Node.js y NestJS.",
                "max_messages": 8,
                "system_prompt": "You are a Node.js backend interviewer. Evaluate Node.js, TypeScript, REST API design, NestJS, and SQL query optimization."
            },
            {
                "title": "Vue.js Frontend Developer",
                "description": (
                    "# Vue.js Frontend Developer\n\n"
                    "## Role Overview\n"
                    "We are hiring a Vue.js developer to construct interactive features and sleek admin dashboards using Vue 3 and Pinia.\n\n"
                    "## Requirements\n"
                    "- Expertise in Vue.js (Vue 3 composition API) and JavaScript/TypeScript.\n"
                    "- Solid understanding of state management (Pinia/Vuex) and bundlers (Vite).\n"
                    "- Ability to create pixel-perfect layouts from Figma designs.\n\n"
                    "## Benefits\n"
                    "- **Salary**: $35,000 - $48,000 MXN gross per month."
                ),
                "short_description": "Desarrollador frontend enfocado en la creación de interfaces con Vue 3.",
                "max_messages": 8,
                "system_prompt": "You are a Vue.js interviewer. Evaluate candidates on Vue 3 composition API, state management with Pinia, and routing."
            },
            {
                "title": "Lead Data Analyst",
                "description": (
                    "# Lead Data Analyst\n\n"
                    "## Role Overview\n"
                    "Lead data analytics operations, translate database schemas into reports, and design business dashboards using SQL and Tableau.\n\n"
                    "## Requirements\n"
                    "- Expert level SQL queries, window functions, and schema design.\n"
                    "- Proficient with business intelligence tools (Tableau, PowerBI).\n"
                    "- Strong communication and presentation skills in English.\n\n"
                    "## Benefits\n"
                    "- **Salary**: $45,000 - $58,000 MXN gross per month."
                ),
                "short_description": "Analista de datos líder para creación de dashboards comerciales.",
                "max_messages": 8,
                "system_prompt": "You are a lead data analyst interviewer. Evaluate the candidate on complex SQL joins, data warehousing, BI tools, and data interpretation."
            },
            {
                "title": "DevOps & Cloud Infrastructure Engineer",
                "description": (
                    "# DevOps & Cloud Infrastructure Engineer\n\n"
                    "## Role Overview\n"
                    "Manage cloud infrastructure on AWS, design CI/CD deployment pipelines, and write Terraform scripts.\n\n"
                    "## Requirements\n"
                    "- Experience with AWS services (EC2, RDS, ECS, Lambda, IAM).\n"
                    "- Infrastructure as Code experience using Terraform.\n"
                    "- Proficient in Docker and Kubernetes orchestration.\n\n"
                    "## Benefits\n"
                    "- **Salary**: $55,000 - $72,000 MXN gross per month."
                ),
                "short_description": "Ingeniero DevOps experto en automatización en la nube AWS y Terraform.",
                "max_messages": 8,
                "system_prompt": "You are a DevOps engineer interviewer. Evaluate AWS configurations, Terraform state management, and container deployment architecture."
            },
            {
                "title": "UI/UX React Frontend Engineer",
                "description": (
                    "# UI/UX React Frontend Engineer\n\n"
                    "## Role Overview\n"
                    "Build stunning interactive experiences with React, focusing on visual animations, micro-interactions, and glassmorphic designs.\n\n"
                    "## Requirements\n"
                    "- Mastery of CSS, Tailwind CSS, and animation libraries (Framer Motion).\n"
                    "- Strong knowledge of React, dynamic rendering, and Figma transitions.\n\n"
                    "## Benefits\n"
                    "- **Salary**: $42,000 - $55,000 MXN gross per month."
                ),
                "short_description": "Desarrollador frontend React especializado en diseño interactivo y animaciones.",
                "max_messages": 8,
                "system_prompt": "You are a UI/UX React developer interviewer. Evaluate React components, CSS properties, accessibility, and micro-interactions."
            },
            {
                "title": "Data Engineer (Apache Spark/ETL)",
                "description": (
                    "# Data Engineer (Apache Spark/ETL)\n\n"
                    "## Role Overview\n"
                    "Design scale-out ETL pipelines, orchestrate workflows, and extract big data insights using Python and Apache Spark.\n\n"
                    "## Requirements\n"
                    "- In-depth experience with Apache Spark (PySpark) and Hadoop ecosystems.\n"
                    "- Strong Python and SQL database query design.\n"
                    "- Experience with orchestrators (Airflow, Prefect) and Snowflake DWH.\n\n"
                    "## Benefits\n"
                    "- **Salary**: $58,000 - $78,000 MXN gross per month."
                ),
                "short_description": "Ingeniero de datos especializado en ETL a gran escala con Apache Spark.",
                "max_messages": 8,
                "system_prompt": "You are a data engineer interviewer. Evaluate candidate on PySpark dataframes, MapReduce theory, Airflow pipelines, and Snowflake partitioning."
            },
            {
                "title": "Office Assistant & Executive Receptionist",
                "description": (
                    "# Office Assistant & Executive Receptionist\n\n"
                    "## Role Overview\n"
                    "We are looking for an organized and welcoming Office Assistant & Executive Receptionist to coordinate administrative tasks, answer calls, and manage front desk operations.\n\n"
                    "## Requirements\n"
                    "- Proven experience as an office assistant, receptionist, or similar administrative role.\n"
                    "- Proficiency in MS Office (Word, Excel, Outlook) and office equipment.\n"
                    "- Excellent organization, scheduling, and phone communication skills.\n"
                    "- Highly professional appearance and attitude.\n\n"
                    "## Benefits\n"
                    "- **Salary**: $12,000 - $16,000 MXN gross per month.\n"
                    "- **Benefits**: Standard law benefits, life insurance."
                ),
                "short_description": "Asistente de oficina y recepción ejecutiva para corporativo.",
                "max_messages": 8,
                "system_prompt": "You are an administrative interviewer. Evaluate the candidate's organizational capabilities, familiarity with office software, and front desk handling scenarios."
            },
            {
                "title": "Clinic & Medical Office Assistant",
                "description": (
                    "# Clinic & Medical Office Assistant\n\n"
                    "## Role Overview\n"
                    "We seek a detail-oriented Clinic & Medical Office Assistant to manage patient appointments, update medical histories, and handle front-desk scheduling in our healthcare center.\n\n"
                    "## Requirements\n"
                    "- Prior experience working in a clinic, hospital, or medical office.\n"
                    "- Basic understanding of medical terminology and office software.\n"
                    "- High level of empathy and patient service skills.\n"
                    "- Strong responsibility regarding patient data privacy (HIPAA compliance/discretion).\n\n"
                    "## Benefits\n"
                    "- **Salary**: $14,000 - $18,000 MXN gross per month."
                ),
                "short_description": "Auxiliar administrativo para consultorio u hospital.",
                "max_messages": 8,
                "system_prompt": "You are a medical office interviewer. Ask about patient coordination, scheduling conflict resolution, file confidentiality, and medical vocabulary basics."
            },
            {
                "title": "Heavy Duty Truck Driver",
                "description": (
                    "# Heavy Duty Truck Driver\n\n"
                    "## Role Overview\n"
                    "Join our logistics fleet as a Heavy Duty Truck Driver. You will be responsible for transporting cargo across regional routes safely and efficiently.\n\n"
                    "## Requirements\n"
                    "- Valid Federal Driver License (Category E or federal equivalent).\n"
                    "- Minimum 4 years of experience driving multi-axle freight trucks.\n"
                    "- Clear understanding of traffic laws, cargo securing regulations, and route logging.\n"
                    "- Basic mechanical knowledge to perform daily truck inspection checks.\n\n"
                    "## Benefits\n"
                    "- **Salary**: $25,000 - $35,000 MXN gross per month (based on travel mileage)."
                ),
                "short_description": "Chofer de carga pesada con licencia federal vigente.",
                "max_messages": 8,
                "system_prompt": "You are a logistics transportation interviewer. Evaluate candidate's knowledge of cargo safety rules, route planning, mechanical checks, and driver safety regulations."
            },
            {
                "title": "Commercial Housekeeping & Cleaning Specialist",
                "description": (
                    "# Commercial Housekeeping & Cleaning Specialist\n\n"
                    "## Role Overview\n"
                    "We are hiring a Commercial Housekeeping & Cleaning Specialist to clean, sanitize, and maintain office buildings, meeting rooms, and shared workspaces.\n\n"
                    "## Requirements\n"
                    "- Solid knowledge of cleaning chemicals, dilution rates, and safety guidelines.\n"
                    "- Experience operating industrial vacuum cleaners, floor polishers, and sanitizing machines.\n"
                    "- Attention to detail and commitment to high sanitation standards.\n\n"
                    "## Benefits\n"
                    "- **Salary**: $8,500 - $11,000 MXN gross per month."
                ),
                "short_description": "Especialista en limpieza, desinfección y mantenimiento de corporativos.",
                "max_messages": 8,
                "system_prompt": "You are a commercial cleaning interviewer. Evaluate candidate on sanitation standards, handling of chemical solutions safely, and floor maintenance equipment operations."
            },
            {
                "title": "Customer Experience Support Agent",
                "description": (
                    "# Customer Experience Support Agent\n\n"
                    "## Role Overview\n"
                    "Join our customer care team to handle telephone inquiries, resolve client issues, and log support tickets in our CRM system.\n\n"
                    "## Requirements\n"
                    "- Exceptional active listening, verbal fluency, and dispute resolution skills.\n"
                    "- Experience using customer support ticketing software (Zendesk, Salesforce CRM).\n"
                    "- Ability to handle difficult conversations calmly and professionally.\n\n"
                    "## Benefits\n"
                    "- **Salary**: $13,000 - $16,500 MXN gross per month."
                ),
                "short_description": "Agente telefónico y digital de atención al cliente y soporte.",
                "max_messages": 8,
                "system_prompt": "You are a customer experience manager interviewer. Put the candidate through active customer dispute scenarios and evaluate CRM systems knowledge."
            },
            {
                "title": "Registered Nurse & Clinical Caregiver",
                "description": (
                    "# Registered Nurse & Clinical Caregiver\n\n"
                    "## Role Overview\n"
                    "We are hiring a Registered Nurse to administer medications, monitor vital signs, and provide compassionate primary healthcare to clinic patients.\n\n"
                    "## Requirements\n"
                    "- Valid Bachelor's Degree in Nursing with professional license (Cédula Profesional).\n"
                    "- Minimum 2 years of hospital or nursing home clinical experience.\n"
                    "- Proficient in IV therapy, wound care, and cardiopulmonary resuscitation (CPR).\n"
                    "- Warm, empathetic, and professional patient interaction.\n\n"
                    "## Benefits\n"
                    "- **Salary**: $22,000 - $30,000 MXN gross per month."
                ),
                "short_description": "Enfermera titulada con cédula profesional para atención clínica.",
                "max_messages": 8,
                "system_prompt": "You are a clinical nursing interviewer. Ask about dosage calculations, IV procedures, response in cardiorespiratory emergencies, and empathetic care."
            },
            {
                "title": "Warehouse Forklift Operator & Logistics Clerk",
                "description": (
                    "# Warehouse Forklift Operator & Logistics Clerk\n\n"
                    "## Role Overview\n"
                    "We seek a certified Forklift Operator to load and unload shipping trucks, relocate stock pallets, and perform physical inventory counts in our distribution center.\n\n"
                    "## Requirements\n"
                    "- Current Forklift Operator DC-3 Certification (Mexican standard).\n"
                    "- Experience operating both sit-down counterbalanced and stand-up reach forklifts.\n"
                    "- Basic knowledge of logistics software and barcode scanning systems.\n\n"
                    "## Benefits\n"
                    "- **Salary**: $11,000 - $14,500 MXN gross per month."
                ),
                "short_description": "Auxiliar de almacén y chofer de montacargas con certificación DC-3.",
                "max_messages": 8,
                "system_prompt": "You are a warehouse operations interviewer. Focus on warehouse safety guidelines, pallet organization in high racks, and forklift inspection checklists."
            },
            {
                "title": "Executive Chauffeur & Private Driver",
                "description": (
                    "# Executive Chauffeur & Private Driver\n\n"
                    "## Role Overview\n"
                    "We are hiring a professional Executive Chauffeur to transport corporate directors and clients safely between offices, airports, and hotels.\n\n"
                    "## Requirements\n"
                    "- Valid chauffeur driver license and clean driving record.\n"
                    "- Mastery of GPS routing applications (Google Maps, Waze) and defensive driving techniques.\n"
                    "- Exceptional punctuality, absolute discretion, and high-end vehicle maintenance knowledge.\n\n"
                    "## Benefits\n"
                    "- **Salary**: $16,000 - $22,000 MXN gross per month."
                ),
                "short_description": "Chofer privado bilingüe para directivos corporativos.",
                "max_messages": 8,
                "system_prompt": "You are a corporate services interviewer. Evaluate driver safety, road conflict resolution, familiarity with routes/traffic apps, and client privacy protocols."
            },
            {
                "title": "Accounts Receivable Billing Clerk",
                "description": (
                    "# Accounts Receivable Billing Clerk\n\n"
                    "## Role Overview\n"
                    "We are looking for a Billing Clerk to generate customer invoices, validate CFDI 4.0 xml files, and follow up on client collection accounts.\n\n"
                    "## Requirements\n"
                    "- Strong knowledge of Mexican tax invoicing rules (SAT, CFDI 4.0 schemas).\n"
                    "- Experience using ERP systems (SAP, CONTPAQi, or similar billing programs).\n"
                    "- Solid spreadsheet skills (Excel formulas, pivots) and collection follow-up experience.\n\n"
                    "## Benefits\n"
                    "- **Salary**: $14,000 - $19,000 MXN gross per month."
                ),
                "short_description": "Auxiliar de facturación y cuentas por cobrar con conocimientos de CFDI 4.0.",
                "max_messages": 8,
                "system_prompt": "You are a financial administration interviewer. Ask about Mexican tax stamp validation, billing corrections, accounts tracking, and collection call scenarios."
            },
            {
                "title": "Industrial Sanitation Specialist",
                "description": (
                    "# Industrial Sanitation Specialist\n\n"
                    "## Role Overview\n"
                    "We seek an Industrial Sanitation Specialist to clean and sanitize food-grade processing machinery, raw materials tanks, and production lines.\n\n"
                    "## Requirements\n"
                    "- Deep understanding of Good Manufacturing Practices (GMP) and HACCP standards.\n"
                    "- Experience handling high-pressure wash systems and CIP (Clean-in-Place) systems.\n"
                    "- Familiarity with chemical safety standards (MSDS sheets, personal protective gear).\n\n"
                    "## Benefits\n"
                    "- **Salary**: $10,500 - $13,500 MXN gross per month."
                ),
                "short_description": "Técnico de sanitización de líneas de producción grado alimenticio.",
                "max_messages": 8,
                "system_prompt": "You are an industrial safety interviewer. Ask about Clean-in-Place (CIP) systems, GMP regulations, chemical hazard control, and cleaning verification tests."
            }
        ]
        
        job_profiles_map = {}
        from datetime import datetime, timedelta
        for idx, job_in in enumerate(job_profiles_data):
            days_valid = 8 + (idx % 14)  # varies between 8 and 21 days
            start_val = datetime.utcnow()
            end_val = start_val + timedelta(days=days_valid)
            job = JobProfile(
                created_by=interviewer_id,
                partner_id=partner.id,
                title=job_in["title"],
                description=job_in["description"],
                short_description=job_in.get("short_description"),
                max_messages=job_in.get("max_messages"),
                system_prompt=job_in["system_prompt"],
                start_at=start_val,
                end_at=end_val
            )
            db.add(job)
            db.commit()
            db.refresh(job)
            print(f"Created job profile: {job.title} (validity: {days_valid} days)")
            
            # Generate embedding for the seeded job profile
            try:
                from src.services.llm import (
                    clean_markdown_for_embedding,
                    generate_job_profile_summary_for_matching,
                    generate_text_embedding,
                )
                matching_text = generate_job_profile_summary_for_matching(job.title, job.description)
                cleaned_text = clean_markdown_for_embedding(matching_text)
                if cleaned_text:
                    job.embedding = generate_text_embedding(cleaned_text)
                    db.commit()
                    print(f"Generated embedding for job profile: {job.title}")
            except Exception as emb_err:
                print(f"Warning: Could not generate embedding for job profile {job.title}: {emb_err}")
                
            job_profiles_map[job.title] = job.id

        # 7. Seed Candidate CV
        candidate_id = users_map["Candidate"]
        candidate_cv = CandidateCV(
            candidate_id=candidate_id,
            title="CV Desarrollador Python Backend",
            summary=(
                "Role Title: Backend Developer\n"
                "Core Skills: Python, FastAPI, Django, PostgreSQL, Docker, AWS, Git\n"
                "Experience Level: Mid-Senior\n"
                "Core Competencies: API Design, Database Optimization, Microservices Architecture, CI/CD\n"
                "Languages: Spanish, English"
            ),
            file_path="/media/cvs/seed_cv.pdf"
        )
        db.add(candidate_cv)
        db.commit()
        db.refresh(candidate_cv)
        print(f"Created seed candidate CV: {candidate_cv.title}")
        
        # Generate embedding for the seeded candidate CV
        try:
            from src.services.llm import clean_markdown_for_embedding, generate_text_embedding
            if candidate_cv.summary:
                cleaned_summary = clean_markdown_for_embedding(candidate_cv.summary)
                candidate_cv.embedding = generate_text_embedding(cleaned_summary)
                db.commit()
                print(f"Generated embedding for candidate CV: {candidate_cv.title}")
        except Exception as emb_err:
            print(f"Warning: Could not generate embedding for candidate CV {candidate_cv.title}: {emb_err}")

        print("Database seeding completed successfully!")
    except Exception as e:
        print(f"Error during seeding: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    seed_db()
