"""Who is who when a professor's name isn't enough, settled by hand. match_people.py reads these lists,
build_professors.py reads the first one, and same_names.py reads the last one.

Every run of combine_data.py writes the names it isn't sure about to data/unsure_matches.md.
Add each one to a list here, and run it again.
"""

# Professor -> their other names in any source: Bluebook, Simple Syllabus, Rate My Professors, the
# directory or the faculty pages. Without degrees.
OTHER_NAMES: dict[str, list[str]] = {
    # The grades say Krishnamurthy, and Simple Syllabus and Rate My Professors say K. K.
    "Krishnamurthy Raman": ["K. K. Raman", "K.K. Raman"],
    # Their syllabus has the other name.
    "Brenda Alvarado": ["Brenda Dominguez"],
    "Jeffery Boone": ["Jeff Boone"],
    "Maria Camargo": ["Elena Camargo"],
    "Md Bin-Shafique": ["Sazzad Bin-Shafique"],
    "Tobechukwu Aguocha": ["Tobe Aguocha"],
    "Youngjoon Joo": ["Youngjoong Joo"],
    # Bluebook has them with the other name as their middle name.
    "Da-Hsiang Lien": ["Donald Lien"],
    "Daniel Galliher": ["Aaron Galliher"],
    "Donna Sanders": ["Elaine Sanders"],
    "John Millican": ["Si Millican"],
    "Jonathan Smith": ["Andrew Smith"],
    "Juan Sanchez": ["J. Manuel Sanchez"],
    "Kathryn Fleuriet": ["K. Jill Fleuriet"],
    "M Guentzel": ["M. Neal Guentzel", "Neal Guentzel"],
    "Maria Jimenez": ["Carolina Jimenez"],
    "Maria Veronica Elias": ["Veronica Elias"],
    "Pablo Morales": ["David Morales"],
    "Patrice Sparks": ["Johnelle Sparks", "P. Johnelle Sparks"],
    # The faculty page has both names: "Zhang, Jianqiu (Michelle)".
    "Jianqiu Zhang": ["Michelle Zhang"],
    # The faculty page has a nickname, in the same department.
    "David Hansen": ["Dave Hansen"],
    "Katherine Rodgers": ["Kate Rodgers"],
    "Ronald Ellis II": ["Ron Ellis"],
    "Steven Cordero": ["Steve Cordero"],
    # The faculty page spells it differently, in the same department.
    "Aleksandra Gruslova": ["Alexandra Gruslova"],
    "Gianluca Zanella": ["Gainluca Zanella"],
    "Thayne Currie": ["Thanye Currie"],
    "Yuexia Zhang": ["Xuexia Zhang"],
    # Nearly the same name, in the same department.
    "Andrea Almaguer": ["Andrea Almaguer-Botero"],
    "Douglas Frantz": ["Doug Frantz"],
    "Emily Shapiro": ["Em Shapiro"],
    "Felicia Castro": ["Felicia Castro-Villarreal"],
    "Ginny Garcia": ["Ginny Garcia-Alexander"],
    "Jeralynn Cossman": ["Lynne Cossman"],
    "Jesse Michael Denton": ["J. Michael Denton", "Michael Denton"],
    "Krystel Castillo Villar": ["Krystel K. Castillo"],
    # The directory has no comma before this degree, so MAUD is read as part of the name.
    "Paola Aguirre Serrano": ["Paola Aguirre Serrano MAUD"],
    "Peter Roming": ["Pete Roming"],
    "Sandra Cardona-Bedoya": ["Sandra Cardona"],
    "William Anding": ["Will Anding"],
}

# Looked at, and the similar name in the directory is somebody else.
SOMEBODY_ELSE = {
    "Amit Kumar",
    "Amy Martinez",
    "Anil Siva Kumar Mekala",
    "Bruno Villarreal",
    "Carlos Montoya Rodriguez",
    "Charles Wilson",
    "Jonathan Martinez",
    "Karthik Kumar Vasudeva",
    "Monique Johnson",
    "Thomas Mitchell",
}

# One person the directory lists twice.
ONE_PERSON = {
    "Charles Wright",  # the Management and Communication syllabi have the same email
    "Elizabeth Sooby",
    "Endia Hayes",
    "Jonathon Halbesleben",  # one entry is the dean's office
    "Sylvia Fernandez",
}

# Two people with one name. Nobody is matched to them until professor_splits.json has the name.
# Then the name comes out of here.
TWO_PEOPLE: set[str] = set()

# Looked at, and there is nothing to split. same_name_report.md leaves these out.
CHECKED_NAMES = {
    # One professor each.
    "Abelardo Ramirez-Hernandez",
    "Andres Romero-Sanchez",
    "Annette Portillo",
    "Benjamin Anderson",
    "Caren Albarian",
    "Charles Wright",
    "Chia Hsu",
    "Claire Walton",
    "David Senseman",
    "Dhireesha Kudithipudi",
    "Elizabeth Reichman",
    "Elizabeth Sooby",
    "Itamar Lerner",
    "James McDonald",
    "Jenny Hsieh",
    "Joel Mejia",
    "John Millican",
    "John Murphy",
    "John Prevost",
    "Karina Vielma",
    "Kenny Walker",
    "Langston Clark",
    "Laura Oliver",
    "Laurie Lewis",
    "Lesleigh Ring",
    "Marc Perry",
    "Mario Salas",
    "Matias De Paula",
    "Michael Noll",
    "Palden Lama",
    "Paul Hunt",
    "Peyman Najafirad",
    "Ram Krishnan",
    "Sara Valdes Cavazos",
    "Sarah Serpas",
    "Susan Dill",
    "Uchenna Emenaha",
    # Two people, but the sources already have them under two names.
    "Carlos Montoya Rodriguez",
    "Carlos Rodriguez",
}
