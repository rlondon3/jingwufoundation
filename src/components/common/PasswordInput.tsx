import { InputHTMLAttributes, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/**
 * A password field with an eye button to show or hide what's typed.
 * Takes the same props as an <input>; `type` is managed here.
 */
const PasswordInput = ({ className = '', ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>) => {
	const [visible, setVisible] = useState(false);
	return (
		<div className='relative'>
			<input {...props} type={visible ? 'text' : 'password'} className={`${className} pr-10`} />
			<button
				type='button'
				onClick={() => setVisible((v) => !v)}
				aria-label={visible ? 'Hide password' : 'Show password'}
				aria-pressed={visible}
				title={visible ? 'Hide password' : 'Show password'}
				className='absolute inset-y-0 right-0 z-20 flex items-center px-3 text-gray-500 hover:text-gray-800 focus:outline-none focus-visible:text-gray-900'
			>
				{visible ? <EyeOff className='w-4 h-4' /> : <Eye className='w-4 h-4' />}
			</button>
		</div>
	);
};

export default PasswordInput;
