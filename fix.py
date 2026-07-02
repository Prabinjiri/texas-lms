import sys
import glob

files = glob.glob('/Users/prabin/Desktop/leads/deployment-ready/frontend*AM/src/pages/Students.jsx')
if not files:
    sys.exit(1)

filepath = files[0]

with open(filepath, 'r') as f:
    lines = f.readlines()

# We need to find the SECOND occurrence of: `const [viewModalStudent, setViewModalStudent] = useState(null);`
first_idx = -1
second_idx = -1

for i, line in enumerate(lines):
    if 'const [viewModalStudent, setViewModalStudent] = useState(null);' in line:
        if first_idx == -1:
            first_idx = i
        else:
            second_idx = i
            break

if second_idx != -1:
    # Delete from second_idx down to the end of the new states block
    # Let's find where the block ends (e.g., `const openWhatsAppModal = (student) => {`)
    end_idx = -1
    for i in range(second_idx, len(lines)):
        if 'const openWhatsAppModal =' in lines[i]:
            end_idx = i
            break
            
    if end_idx != -1:
        new_lines = lines[:second_idx] + lines[end_idx:]
        with open(filepath, 'w') as f:
            f.writelines(new_lines)
        print("Fixed duplicates.")
    else:
        print("Could not find end of block.")
else:
    print("No duplicates found.")
