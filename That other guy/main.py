from math import floor
min = 0
max = 100
print('Hey there! Can I guess your number from 1-100?')

guessed = False
guess = 0
guesses = 0

while guessed == False:
    guess = floor((max + min) / 2)
    print('Is your number ' + str(guess) + '?')
    result = input('>>')
    if result == '=':
        guessed = True
        break
    elif result == 'less':
        max = guess
        print('Hmm...')
    elif result == 'more':
        min = guess
        print('Okay...')
    else:
        print('That was an invalid answer!')

    # print('Now I know the number is from ' + str(min) + '-' + str(max))
    guesses += 1

print('Hooray! I guessed your number was ' + str(guess) + ' in only ' + str(guesses) + ' guesses!')