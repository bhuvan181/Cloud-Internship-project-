#!/usr/bin/env python3
"""
Backend API Testing for Note Vault Application
Tests all backend endpoints systematically
"""

import requests
import json
import time
from datetime import datetime

# Configuration
BASE_URL = "https://48a22c20-4008-4098-b5d9-e9d0075d74c0.preview.emergentagent.com/api"
TEST_USER_EMAIL = "sarah.johnson@example.com"
TEST_USER_USERNAME = "sarah_johnson"
TEST_USER_PASSWORD = "SecurePass123!"

class NoteVaultTester:
    def __init__(self):
        self.base_url = BASE_URL
        self.token = None
        self.user_id = None
        self.test_results = []
        
    def log_result(self, test_name, success, message, details=None):
        """Log test results"""
        result = {
            "test": test_name,
            "success": success,
            "message": message,
            "timestamp": datetime.now().isoformat(),
            "details": details
        }
        self.test_results.append(result)
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}: {message}")
        if details and not success:
            print(f"   Details: {details}")
    
    def make_request(self, method, endpoint, data=None, headers=None):
        """Make HTTP request with error handling"""
        url = f"{self.base_url}{endpoint}"
        try:
            if method.upper() == "GET":
                response = requests.get(url, headers=headers, params=data)
            elif method.upper() == "POST":
                response = requests.post(url, json=data, headers=headers)
            elif method.upper() == "PUT":
                response = requests.put(url, json=data, headers=headers)
            elif method.upper() == "DELETE":
                response = requests.delete(url, headers=headers)
            
            return response
        except Exception as e:
            return None, str(e)
    
    def get_auth_headers(self):
        """Get authorization headers"""
        if not self.token:
            return {}
        return {"Authorization": f"Bearer {self.token}"}
    
    def test_user_registration(self):
        """Test user registration endpoint"""
        print("\n=== Testing User Registration ===")
        
        user_data = {
            "email": TEST_USER_EMAIL,
            "username": TEST_USER_USERNAME,
            "password": TEST_USER_PASSWORD
        }
        
        response = self.make_request("POST", "/register", user_data)
        
        if response is None:
            self.log_result("User Registration", False, "Failed to connect to server")
            return False
            
        if response.status_code == 201 or response.status_code == 200:
            try:
                data = response.json()
                self.user_id = data.get("id")
                self.log_result("User Registration", True, f"User registered successfully with ID: {self.user_id}")
                return True
            except:
                self.log_result("User Registration", False, "Invalid response format", response.text)
                return False
        elif response.status_code == 400:
            # User might already exist, try to continue
            self.log_result("User Registration", True, "User already exists (continuing with login)")
            return True
        else:
            self.log_result("User Registration", False, f"Registration failed with status {response.status_code}", response.text)
            return False
    
    def test_user_login(self):
        """Test user login endpoint"""
        print("\n=== Testing User Login ===")
        
        login_data = {
            "email": TEST_USER_EMAIL,
            "password": TEST_USER_PASSWORD
        }
        
        response = self.make_request("POST", "/login", login_data)
        
        if response is None:
            self.log_result("User Login", False, "Failed to connect to server")
            return False
            
        if response.status_code == 200:
            try:
                data = response.json()
                self.token = data.get("access_token")
                if self.token:
                    self.log_result("User Login", True, "Login successful, JWT token received")
                    return True
                else:
                    self.log_result("User Login", False, "No access token in response", data)
                    return False
            except:
                self.log_result("User Login", False, "Invalid response format", response.text)
                return False
        else:
            self.log_result("User Login", False, f"Login failed with status {response.status_code}", response.text)
            return False
    
    def test_get_user_info(self):
        """Test get current user info endpoint"""
        print("\n=== Testing Get User Info ===")
        
        response = self.make_request("GET", "/me", headers=self.get_auth_headers())
        
        if response is None:
            self.log_result("Get User Info", False, "Failed to connect to server")
            return False
            
        if response.status_code == 200:
            try:
                data = response.json()
                self.user_id = data.get("id")
                self.log_result("Get User Info", True, f"User info retrieved: {data.get('username')} ({data.get('email')})")
                return True
            except:
                self.log_result("Get User Info", False, "Invalid response format", response.text)
                return False
        else:
            self.log_result("Get User Info", False, f"Failed with status {response.status_code}", response.text)
            return False
    
    def test_folder_management(self):
        """Test folder CRUD operations"""
        print("\n=== Testing Folder Management ===")
        
        # Create folder
        folder_data = {"name": "Work Projects"}
        response = self.make_request("POST", "/folders", folder_data, self.get_auth_headers())
        
        if response is None or response.status_code != 200:
            self.log_result("Create Folder", False, f"Failed to create folder: {response.status_code if response else 'No response'}")
            return False
        
        try:
            folder = response.json()
            folder_id = folder.get("id")
            self.log_result("Create Folder", True, f"Folder created with ID: {folder_id}")
        except:
            self.log_result("Create Folder", False, "Invalid response format", response.text)
            return False
        
        # List folders
        response = self.make_request("GET", "/folders", headers=self.get_auth_headers())
        
        if response is None or response.status_code != 200:
            self.log_result("List Folders", False, f"Failed to list folders: {response.status_code if response else 'No response'}")
            return False
        
        try:
            folders = response.json()
            if isinstance(folders, list) and len(folders) > 0:
                self.log_result("List Folders", True, f"Retrieved {len(folders)} folders")
            else:
                self.log_result("List Folders", False, "No folders returned or invalid format")
                return False
        except:
            self.log_result("List Folders", False, "Invalid response format", response.text)
            return False
        
        # Delete folder
        response = self.make_request("DELETE", f"/folders/{folder_id}", headers=self.get_auth_headers())
        
        if response is None or response.status_code != 200:
            self.log_result("Delete Folder", False, f"Failed to delete folder: {response.status_code if response else 'No response'}")
            return False
        
        self.log_result("Delete Folder", True, "Folder deleted successfully")
        return True
    
    def test_tag_management(self):
        """Test tag CRUD operations"""
        print("\n=== Testing Tag Management ===")
        
        # Create tag
        tag_data = {"name": "Important", "color": "#ff6b6b"}
        response = self.make_request("POST", "/tags", tag_data, self.get_auth_headers())
        
        if response is None or response.status_code != 200:
            self.log_result("Create Tag", False, f"Failed to create tag: {response.status_code if response else 'No response'}")
            return False
        
        try:
            tag = response.json()
            tag_id = tag.get("id")
            self.log_result("Create Tag", True, f"Tag created with ID: {tag_id}")
        except:
            self.log_result("Create Tag", False, "Invalid response format", response.text)
            return False
        
        # List tags
        response = self.make_request("GET", "/tags", headers=self.get_auth_headers())
        
        if response is None or response.status_code != 200:
            self.log_result("List Tags", False, f"Failed to list tags: {response.status_code if response else 'No response'}")
            return False
        
        try:
            tags = response.json()
            if isinstance(tags, list):
                self.log_result("List Tags", True, f"Retrieved {len(tags)} tags")
                return True
            else:
                self.log_result("List Tags", False, "Invalid response format")
                return False
        except:
            self.log_result("List Tags", False, "Invalid response format", response.text)
            return False
    
    def test_note_crud_operations(self):
        """Test note CRUD operations"""
        print("\n=== Testing Note CRUD Operations ===")
        
        # Create note
        note_data = {
            "title": "Meeting Notes - Q4 Planning",
            "content": "Discussed quarterly goals, budget allocation, and team expansion plans. Key decisions: hire 2 developers, increase marketing budget by 30%.",
            "tags": ["Important"],
            "is_template": False
        }
        
        response = self.make_request("POST", "/notes", note_data, self.get_auth_headers())
        
        if response is None or response.status_code != 200:
            self.log_result("Create Note", False, f"Failed to create note: {response.status_code if response else 'No response'}")
            return False
        
        try:
            note = response.json()
            note_id = note.get("id")
            self.log_result("Create Note", True, f"Note created with ID: {note_id}")
        except:
            self.log_result("Create Note", False, "Invalid response format", response.text)
            return False
        
        # Get all notes
        response = self.make_request("GET", "/notes", headers=self.get_auth_headers())
        
        if response is None or response.status_code != 200:
            self.log_result("List Notes", False, f"Failed to list notes: {response.status_code if response else 'No response'}")
            return False
        
        try:
            notes = response.json()
            if isinstance(notes, list):
                self.log_result("List Notes", True, f"Retrieved {len(notes)} notes")
            else:
                self.log_result("List Notes", False, "Invalid response format")
                return False
        except:
            self.log_result("List Notes", False, "Invalid response format", response.text)
            return False
        
        # Get specific note
        response = self.make_request("GET", f"/notes/{note_id}", headers=self.get_auth_headers())
        
        if response is None or response.status_code != 200:
            self.log_result("Get Note", False, f"Failed to get note: {response.status_code if response else 'No response'}")
            return False
        
        try:
            note = response.json()
            self.log_result("Get Note", True, f"Retrieved note: {note.get('title')}")
        except:
            self.log_result("Get Note", False, "Invalid response format", response.text)
            return False
        
        # Update note
        update_data = {
            "title": "Updated Meeting Notes - Q4 Planning",
            "is_favorite": True
        }
        
        response = self.make_request("PUT", f"/notes/{note_id}", update_data, self.get_auth_headers())
        
        if response is None or response.status_code != 200:
            self.log_result("Update Note", False, f"Failed to update note: {response.status_code if response else 'No response'}")
            return False
        
        try:
            updated_note = response.json()
            if updated_note.get("is_favorite") == True:
                self.log_result("Update Note", True, "Note updated successfully (marked as favorite)")
            else:
                self.log_result("Update Note", False, "Note update didn't apply correctly")
                return False
        except:
            self.log_result("Update Note", False, "Invalid response format", response.text)
            return False
        
        # Test soft delete (move to trash)
        response = self.make_request("DELETE", f"/notes/{note_id}", headers=self.get_auth_headers())
        
        if response is None or response.status_code != 200:
            self.log_result("Delete Note (Soft)", False, f"Failed to delete note: {response.status_code if response else 'No response'}")
            return False
        
        self.log_result("Delete Note (Soft)", True, "Note moved to trash successfully")
        
        # Store note_id for trash tests
        self.test_note_id = note_id
        return True
    
    def test_advanced_note_features(self):
        """Test advanced note features"""
        print("\n=== Testing Advanced Note Features ===")
        
        # Create template note
        template_data = {
            "title": "Weekly Report Template",
            "content": "## Accomplishments\n\n## Challenges\n\n## Next Week Goals\n\n",
            "is_template": True
        }
        
        response = self.make_request("POST", "/notes", template_data, self.get_auth_headers())
        
        if response is None or response.status_code != 200:
            self.log_result("Create Template", False, f"Failed to create template: {response.status_code if response else 'No response'}")
            return False
        
        try:
            template = response.json()
            template_id = template.get("id")
            self.log_result("Create Template", True, f"Template created with ID: {template_id}")
        except:
            self.log_result("Create Template", False, "Invalid response format", response.text)
            return False
        
        # Test search functionality
        response = self.make_request("GET", "/notes", {"search": "Weekly"}, self.get_auth_headers())
        
        if response is None or response.status_code != 200:
            self.log_result("Search Notes", False, f"Failed to search notes: {response.status_code if response else 'No response'}")
            return False
        
        try:
            search_results = response.json()
            if isinstance(search_results, list):
                found_template = any(note.get("title") == "Weekly Report Template" for note in search_results)
                if found_template:
                    self.log_result("Search Notes", True, f"Search returned {len(search_results)} results, template found")
                else:
                    self.log_result("Search Notes", False, "Search didn't find the expected template")
                    return False
            else:
                self.log_result("Search Notes", False, "Invalid search response format")
                return False
        except:
            self.log_result("Search Notes", False, "Invalid response format", response.text)
            return False
        
        # Test filter by templates
        response = self.make_request("GET", "/notes", {"is_template": True}, self.get_auth_headers())
        
        if response is None or response.status_code != 200:
            self.log_result("Filter Templates", False, f"Failed to filter templates: {response.status_code if response else 'No response'}")
            return False
        
        try:
            templates = response.json()
            if isinstance(templates, list) and len(templates) > 0:
                self.log_result("Filter Templates", True, f"Found {len(templates)} templates")
            else:
                self.log_result("Filter Templates", False, "No templates found or invalid format")
                return False
        except:
            self.log_result("Filter Templates", False, "Invalid response format", response.text)
            return False
        
        return True
    
    def test_trash_functionality(self):
        """Test trash and restore functionality"""
        print("\n=== Testing Trash Functionality ===")
        
        # Get trash notes
        response = self.make_request("GET", "/notes/trash", headers=self.get_auth_headers())
        
        if response is None or response.status_code != 200:
            self.log_result("Get Trash Notes", False, f"Failed to get trash notes: {response.status_code if response else 'No response'}")
            return False
        
        try:
            trash_notes = response.json()
            if isinstance(trash_notes, list):
                self.log_result("Get Trash Notes", True, f"Retrieved {len(trash_notes)} notes from trash")
                
                if len(trash_notes) > 0 and hasattr(self, 'test_note_id'):
                    # Test restore functionality
                    response = self.make_request("POST", f"/notes/{self.test_note_id}/restore", headers=self.get_auth_headers())
                    
                    if response is None or response.status_code != 200:
                        self.log_result("Restore Note", False, f"Failed to restore note: {response.status_code if response else 'No response'}")
                        return False
                    
                    self.log_result("Restore Note", True, "Note restored successfully")
                    
                    # Test permanent delete
                    # First move back to trash
                    self.make_request("DELETE", f"/notes/{self.test_note_id}", headers=self.get_auth_headers())
                    
                    # Then permanently delete
                    response = self.make_request("DELETE", f"/notes/{self.test_note_id}/permanent", headers=self.get_auth_headers())
                    
                    if response is None or response.status_code != 200:
                        self.log_result("Permanent Delete", False, f"Failed to permanently delete: {response.status_code if response else 'No response'}")
                        return False
                    
                    self.log_result("Permanent Delete", True, "Note permanently deleted successfully")
                
            else:
                self.log_result("Get Trash Notes", False, "Invalid response format")
                return False
        except:
            self.log_result("Get Trash Notes", False, "Invalid response format", response.text)
            return False
        
        return True
    
    def test_statistics(self):
        """Test statistics endpoint"""
        print("\n=== Testing Statistics ===")
        
        response = self.make_request("GET", "/stats", headers=self.get_auth_headers())
        
        if response is None or response.status_code != 200:
            self.log_result("Get Statistics", False, f"Failed to get statistics: {response.status_code if response else 'No response'}")
            return False
        
        try:
            stats = response.json()
            required_fields = ["total_notes", "favorites", "templates", "trash_count"]
            
            if all(field in stats for field in required_fields):
                self.log_result("Get Statistics", True, f"Statistics retrieved: {stats}")
                return True
            else:
                self.log_result("Get Statistics", False, f"Missing required fields in stats: {stats}")
                return False
        except:
            self.log_result("Get Statistics", False, "Invalid response format", response.text)
            return False
    
    def run_all_tests(self):
        """Run all backend tests"""
        print("🚀 Starting Note Vault Backend API Tests")
        print(f"Testing against: {self.base_url}")
        print("=" * 60)
        
        # Authentication tests
        if not self.test_user_registration():
            return False
        
        if not self.test_user_login():
            return False
        
        if not self.test_get_user_info():
            return False
        
        # Core functionality tests
        if not self.test_folder_management():
            return False
        
        if not self.test_tag_management():
            return False
        
        if not self.test_note_crud_operations():
            return False
        
        if not self.test_advanced_note_features():
            return False
        
        if not self.test_trash_functionality():
            return False
        
        if not self.test_statistics():
            return False
        
        return True
    
    def print_summary(self):
        """Print test summary"""
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        
        passed = sum(1 for result in self.test_results if result["success"])
        total = len(self.test_results)
        
        print(f"Total Tests: {total}")
        print(f"Passed: {passed}")
        print(f"Failed: {total - passed}")
        print(f"Success Rate: {(passed/total)*100:.1f}%")
        
        if total - passed > 0:
            print("\n❌ Failed Tests:")
            for result in self.test_results:
                if not result["success"]:
                    print(f"  - {result['test']}: {result['message']}")
        
        print("\n" + "=" * 60)

if __name__ == "__main__":
    tester = NoteVaultTester()
    success = tester.run_all_tests()
    tester.print_summary()
    
    if success:
        print("🎉 All tests completed successfully!")
    else:
        print("⚠️  Some tests failed. Check the details above.")